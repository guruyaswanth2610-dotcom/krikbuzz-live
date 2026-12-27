# Architecture — Krikbuzz Live

This document explains the system architecture, database schema (data model), real-time replay protocol, AI grounding pipeline, and key engineering trade-offs behind **Krikbuzz Live**.

---

## 1. High-Level System Architecture

Krikbuzz Live can run in two modes with zero code changes:
1. **Unified server (Render / local / Docker):** Express 5 serves `/api/*`, `MatchHub` handles `/ws`, and static `client/dist` is served from the same Node.js 22 process.
2. **Split deployment (Vercel + Render):** Vercel CDN serves the React/Vite PWA with `VITE_API_URL` pointing to the Render API/WebSocket origin.

```mermaid
flowchart TB
    subgraph Client ["Client Layer (React 19 + Vite + TypeScript PWA)"]
        UI["Dark Stadium UI<br/>Scoreboard · Scorecard · Predictor · Chat · Ask AI"]
        WS_C["useMatchSocket<br/>Auto-reconnect + lastSeq tracking"]
        SW["Service Worker (sw.js)<br/>Offline shell & last scorecard cache"]
    end

    subgraph Edge ["Hosting & Delivery"]
        VERCEL["Vercel CDN<br/>(Optional separate frontend host)"]
        RENDER["Render Web Service / Node 22<br/>(API + WS + client/dist)"]
    end

    subgraph Server ["Backend Core (server/src/)"]
        API["REST API (app.ts)<br/>Auth · Matches · Standings · Chat · Ask · Simulate"]
        HUB["MatchHub (hub.ts)<br/>/ws?matchId=...&since=seq"]
        SIM["MatchSimulator (simulator.ts)<br/>Always-live match loops"]
        CRICKET["Scorecard Engine (cricket.ts)<br/>Deterministic delivery-to-stat math"]
        AI["AI Engine (ai.ts)<br/>Gemini → Groq → OpenAI → Local Fallback"]
        CHAT["Chat Guard (chat.ts)<br/>Rate limit + obfuscation-aware moderation"]
        AUTH["Auth (auth.ts)<br/>scrypt + HMAC-SHA256 JWT"]
    end

    subgraph Data ["Persistence & Optional Horizontal Scale"]
        DB[("SQLite (node:sqlite)<br/>WAL-ready single-file DB")]
        REDIS[("Redis Pub/Sub (Optional)<br/>Multi-instance WS bridge")]
    end

    VERCEL -.->|Static assets| UI
    UI -->|HTTPS REST| API
    WS_C <-->|WSS real-time & replay| HUB
    RENDER --> API
    RENDER --> HUB
    SIM -->|Persist ball with monotonic seq| DB
    SIM -->|Broadcast ball event| HUB
    API --> AUTH
    API --> CRICKET
    API --> CHAT
    API --> AI
    API --> DB
    AI -->|Verified facts snapshot| CRICKET
    HUB <-->|"Replay query (seq > since)"| DB
    HUB <-.->|When REDIS_URL is set| REDIS
```

---

## 2. Data Model (SQLite — `server/src/db.ts`)

All live state is persisted in SQLite via Node.js 22's built-in `node:sqlite` (`DatabaseSync`). Scorecards are **never stored as mutable counters**; they are computed deterministically from the append-only `balls` log so totals, overs, strike rates, economy, and fall of wickets can never drift out of sync.

```mermaid
erDiagram
    users ||--o{ predictions : "places"
    users ||--o{ chat_messages : "sends"
    matches ||--o{ balls : "records"
    matches ||--o{ innings_summaries : "summarizes"
    matches ||--o{ predictions : "hosts"
    matches ||--o{ chat_messages : "hosts"

    users {
        TEXT id PK
        TEXT email UK "UNIQUE NOT NULL"
        TEXT password_hash "scrypt salt:hash"
        TEXT name
        TEXT role "CHECK(fan | admin)"
        TEXT created_at
    }

    matches {
        TEXT id PK
        TEXT title
        TEXT short_title
        TEXT team_a
        TEXT team_a_short
        TEXT team_b
        TEXT team_b_short
        TEXT venue
        INTEGER max_overs "DEFAULT 6"
        TEXT status "DEFAULT live"
        INTEGER current_cycle "DEFAULT 1"
        INTEGER paused "DEFAULT 0"
        INTEGER is_demo "DEFAULT 0"
        TEXT created_at
    }

    balls {
        INTEGER id PK
        TEXT match_id FK
        INTEGER cycle
        INTEGER seq "UNIQUE(match_id, seq)"
        INTEGER innings "CHECK(1 | 2)"
        INTEGER over_num
        INTEGER ball_in_over
        TEXT over_ball
        TEXT batter
        TEXT non_striker
        TEXT bowler
        INTEGER runs_bat
        INTEGER extras
        TEXT extra_type
        INTEGER total_runs
        INTEGER is_legal "0 for Wd/Nb"
        INTEGER is_wicket
        TEXT wicket_type "nullable"
        TEXT wicket_player "nullable"
        TEXT outcome
        TEXT commentary "nullable"
        TEXT commentary_source "nullable"
        TEXT created_at
    }

    innings_summaries {
        INTEGER id PK
        TEXT match_id FK
        INTEGER cycle
        INTEGER innings "CHECK(1 | 2)"
        TEXT team
        TEXT summary
        TEXT highlights_json
        INTEGER total_runs
        INTEGER wickets
        TEXT overs
        REAL run_rate
        TEXT created_at
    }

    predictions {
        INTEGER id PK
        TEXT match_id FK
        INTEGER cycle
        TEXT user_id FK
        INTEGER innings "CHECK(1 | 2)"
        INTEGER over_num
        TEXT bucket "CHECK(0-5 | 6-10 | 11+)"
        TEXT status "DEFAULT pending"
        INTEGER actual_runs "nullable"
        TEXT actual_bucket "nullable"
        INTEGER points "nullable"
        TEXT created_at
        TEXT scored_at "nullable"
    }

    chat_messages {
        INTEGER id PK
        TEXT match_id FK
        TEXT user_id FK
        TEXT user_name
        TEXT user_role
        TEXT text
        TEXT created_at
    }

    league_standings {
        INTEGER id PK
        TEXT league_code
        TEXT gender "CHECK(men | women)"
        INTEGER season
        TEXT team
        TEXT short "UNIQUE(league_code, season, short)"
        INTEGER played
        INTEGER won
        INTEGER lost
        INTEGER tied
        INTEGER points
        REAL net_run_rate
        TEXT form_json
        INTEGER champion
    }
```

### Key Integrity Constraints & Indexes
- `balls`: `UNIQUE(match_id, seq)` + `idx_balls_match_seq(match_id, seq)` and `idx_balls_match_cycle(match_id, cycle, seq)` for fast ordered reconnect replay.
- `predictions`: `UNIQUE(match_id, cycle, user_id, innings, over_num)` prevents duplicate bets for the same over at the database level (returns HTTP `409`).
- `innings_summaries`: `UNIQUE(match_id, cycle, innings)` guarantees one summary per completed innings.
- `chat_messages`: `idx_chat_match(match_id, id DESC)` for fast recent-history reads.
- `league_standings`: `UNIQUE(league_code, season, short)` for idempotent seeding across leagues/years.
- Foreign keys use `ON DELETE CASCADE` on match/user child records.

---

## 3. Real-Time WebSocket Replay Protocol (`server/src/hub.ts`)

Reconnecting fans receive every missed delivery **in strict ascending `seq` order** before any new live deliveries — with zero gaps and zero duplicates.

```mermaid
sequenceDiagram
    participant C as Client (useMatchSocket)
    participant H as MatchHub (/ws)
    participant DB as SQLite

    Note over C: Dropped connection at seq = 42
    C->>H: Connect /ws?matchId=demo&since=42
    activate H
    Note over H: Register socket with replaying=true<br/>Queue incoming live events in pendingLive[]

    H->>DB: SELECT * FROM balls WHERE match_id='demo' AND seq > 42 ORDER BY seq ASC
    DB-->>H: Balls [43, 44, 45]

    loop Historical Replay
        H-->>C: ball { seq: 43..45, replayed: true }
    end

    Note over H: Flush pendingLive[] skipping seq <= lastSentSeq
    H-->>C: ball { seq: 46, replayed: false }
    H-->>C: replay_complete { replayedCount: 3 }
    Note over H: Flip replaying=false (normal live fan-out)
    deactivate H
```

---

## 4. Grounded AI Anti-Hallucination Pipeline (`server/src/ai.ts`)

Commentary is generated asynchronously after each ball is already broadcast so AI latency never blocks live updates. Q&A ("Ask the match") passes through four guardrails:

```mermaid
flowchart LR
    Q["User Question<br/>(Text or Voice)"] --> GATE{"1. Pre-LLM<br/>Refusal Gate"}
    GATE -->|Out-of-scope:<br/>weather, tickets, toss| REFUSE["Honest Refusal<br/>refused: true"]
    GATE -->|In-scope| FACTS["2. Deterministic Facts<br/>Snapshot from SQLite"]
    FACTS --> LLM["3. Optional LLM<br/>(Gemini / Groq / OpenAI)"]
    LLM --> CHECK{"4. Post-Generation<br/>Numeric Verification"}
    CHECK -->|Every number in facts| ANS["Return Verified Answer"]
    CHECK -->|Any ungrounded number<br/>or no API key| LOCAL["Deterministic Grounded<br/>Fallback Engine"]
    LOCAL --> ANS
```

---

## 5. Key Engineering Trade-offs

| Decision | Chosen Approach | Alternative Considered | Rationale & Trade-off |
| --- | --- | --- | --- |
| **Database** | Built-in `node:sqlite` (`DatabaseSync`) | PostgreSQL / MongoDB | Zero external infra or native addon build steps for local & demo runs. Trade-off: single-writer lock and ephemeral storage on free-tier PaaS (Render Free resets disk on redeploy). |
| **Scorecard Consistency** | Event-sourced from append-only `balls` | Mutable scorecard columns | Impossible for runs, wickets, overs, or FOW to drift; trivial replay & auditing. Trade-off: slightly more CPU to recompute for very long matches (mitigable with snapshots). |
| **WebSocket Payload** | Full `scorecard` snapshot on each `ball` event | Lightweight delta patches | Simpler client state reconciliation and instant correctness on reconnect. Trade-off: higher egress bandwidth at 100k+ concurrent fans (delta patches + CDN-cached HTTP scorecard would be used at scale). |
| **AI Commentary & Q&A** | Provider-agnostic (Gemini → Groq → OpenAI) + deterministic fallback | Mandatory external LLM | App works with zero API keys, instant local latency, and zero hallucinated numbers. Trade-off: fallback prose is less varied than a frontier LLM. |
| **Rate Limiting** | In-memory sliding window (`5 msgs / 10s`) | Redis-backed limiter | Fast, zero-dependency, exact per-process enforcement. Trade-off: per-instance limits under horizontal scaling (move to Redis INCR/Lua script for global enforcement). |
| **Auth** | `scrypt` + stateless HMAC-SHA256 JWT | Server-side sessions | Stateless, works cleanly across multiple instances and split origins. Trade-off: no instant token revocation list without adding Redis/DB lookup. |
| **Hosting** | Unified Render + optional Vercel CDN | Microservices / Kubernetes | Simple, free-tier friendly deployment. Trade-off: Render free tier has ~30–50s cold starts after inactivity. |

---

## 6. What Breaks First at 100,000 Concurrent Fans (and How to Scale)

1. **Single-process WebSocket fan-out & memory:** Looping over 100k sockets in one Node.js event loop hits GC pauses, slow-consumer backpressure, and OS file-descriptor limits.
   - *Fix:* Shard WS gateways across 10–20 pods behind a load balancer using Redis Pub/Sub (already wired in `hub.ts` via `REDIS_URL`), Kafka, or NATS.
2. **SQLite single-writer lock & replay thundering herd:** Thousands of clients reconnecting simultaneously after a wicket hit SQLite synchronously.
   - *Fix:* Move persistence to PostgreSQL and serve the last N deliveries per match from **Redis Streams** with client exponential backoff + jitter.
3. **Egress bandwidth on per-ball full scorecards:** Sending ~2 KB × 100k clients = ~200 MB per delivery.
   - *Fix:* Broadcast compact delta patches over WS and serve full scorecards over CDN-cached HTTP (`Cache-Control: s-maxage=1`).
