<div align="center">

# Krikbuzz Live

**Real-time, mobile-first cricket match centre with WebSocket replay, live predictions, moderated fan chat, and grounded AI commentary.**

[![Live Frontend — Vercel](https://img.shields.io/badge/Frontend-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://krikbuzz-live-two-alpha.vercel.app/)
[![Live App & API — Render](https://img.shields.io/badge/Fullstack_&_API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)](https://krikbuzz-live-api-i0b9.onrender.com/)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22.5+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express 5](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-node:sqlite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)

<p>
  <a href="https://krikbuzz-live-two-alpha.vercel.app/"><strong>Live Demo (Vercel)</strong></a> ·
  <a href="https://krikbuzz-live-api-i0b9.onrender.com/"><strong>Unified App (Render)</strong></a> ·
  <a href="https://krikbuzz-live-api-i0b9.onrender.com/api/health"><strong>API Health</strong></a> ·
  <a href="#system-architecture"><strong>Architecture</strong></a> ·
  <a href="ARCHITECTURE.md"><strong>ARCHITECTURE.md</strong></a> ·
  <a href="#quick-start"><strong>Quick Start</strong></a> ·
  <a href="#api-reference"><strong>API Docs</strong></a>
</p>

</div>

---

## Screenshots

### Live Match Centre
> Multi-league live ticker (KPL, ICC, IPL, WPL), real-time scoreboard, win probability bar, projected score, recent deliveries, AI Innings Summary, and Over Run Predictor.

![Krikbuzz Live Match Centre](docs/screenshots/live-match-centre.png)

<details open>
<summary><strong>More Views — Scorecard &amp; Grounded Ask AI</strong></summary>

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Full Scorecard &amp; Over-by-Over Breakdown</strong>
      <br /><br />
      <img src="docs/screenshots/scorecard.png" alt="Scorecard and Over-by-Over Breakdown" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Live Commentary &amp; Grounded Ask AI</strong>
      <br /><br />
      <img src="docs/screenshots/ask-ai-commentary.png" alt="Live Commentary and Grounded Ask AI" width="100%" />
    </td>
  </tr>
</table>

</details>

---

## System Architecture

Krikbuzz Live runs either as a **split deployment** (Vercel CDN frontend + Render API/WebSocket backend) or as a **single unified Node.js server** that serves `client/dist` alongside `/api` and `/ws`.

```mermaid
flowchart TB
    subgraph Client ["Client Layer (React 19 + Vite + TypeScript PWA)"]
        UI["Dark Stadium UI<br/>Scoreboard · Scorecard · Predictor · Chat · Ask AI"]
        WS_C["useMatchSocket<br/>Auto-reconnect + seq tracking"]
        SW["Service Worker (sw.js)<br/>Offline shell & last scorecard cache"]
    end

    subgraph Edge ["Hosting & Delivery"]
        VERCEL["Vercel CDN<br/>(Optional separate frontend host)"]
        RENDER["Render Web Service / Node 22<br/>(Serves API + WS + client/dist)"]
    end

    subgraph Server ["Backend Core (Express 5 + ws)"]
        API["REST API (/api/*)<br/>Auth · Matches · Standings · Chat · Ask · Simulate"]
        HUB["MatchHub (WebSocket Server)<br/>/ws?matchId=...&since=seq"]
        SIM["Match Simulator<br/>4 concurrent live matches"]
        AI["AI Engine<br/>Gemini → Groq → OpenAI → Local Fallback"]
        MOD["Moderation & Rate Limiter<br/>5 msgs / 10s · obfuscation-aware"]
    end

    subgraph Data ["Persistence & Optional Horizontal Scale"]
        DB[("SQLite (node:sqlite)<br/>Users · Matches · Balls · Predictions · Chat")]
        REDIS[("Redis Pub/Sub (Optional)<br/>Multi-instance WS fan-out")]
    end

    VERCEL -.->|Static assets| UI
    UI -->|HTTPS REST| API
    WS_C <-->|WSS real-time & replay| HUB
    RENDER --> API
    RENDER --> HUB
    SIM -->|Persist ball with monotonic seq| DB
    SIM -->|Broadcast| HUB
    API --> DB
    API --> MOD
    API --> AI
    AI -->|Computed match facts| DB
    HUB <-->|Historical replay query| DB
    HUB <-.->|REDIS_URL set| REDIS
```

---

## WebSocket Zero-Gap Replay Flow

Every persisted delivery gets a strictly increasing integer `(match_id, seq)`. When a client reconnects after a drop, `MatchHub` replays every missed delivery **in strict order** before flushing live deliveries that arrived during replay — eliminating gaps and duplicates.

```mermaid
sequenceDiagram
    participant C as Client (useMatchSocket)
    participant H as MatchHub (/ws)
    participant DB as SQLite

    Note over C: Connection dropped at seq = 42
    C->>H: Connect /ws?matchId=demo&since=42
    activate H
    Note over H: Register socket in replaying=true mode<br/>Buffer new live events in pendingLive[]

    H->>DB: SELECT * FROM balls WHERE match_id='demo' AND seq > 42 ORDER BY seq ASC
    DB-->>H: Balls [43, 44, 45]

    loop Historical Replay
        H-->>C: ball { seq: 43..45, replayed: true }
    end

    Note over H: Flush pendingLive[] skipping seq <= lastSentSeq
    H-->>C: ball { seq: 46, replayed: false }
    H-->>C: replay_complete { replayedCount: 3 }
    Note over H: Switch socket to replaying=false (live)
    deactivate H

    loop Live Updates
        H-->>C: ball { seq: 47+, replayed: false }
        H-->>C: commentary / chat / leaderboard / innings_summary
    end
```

---

## Grounded AI Pipeline (Anti-Hallucination Guardrails)

"Ask the match" and live commentary work out of the box with **zero API keys** using a deterministic grounded engine, and seamlessly upgrade to **Gemini**, **Groq**, or **OpenAI/OpenRouter** when keys are configured.

```mermaid
flowchart LR
    Q["User Question<br/>(Text or Voice)"] --> GATE{"Pre-LLM<br/>Refusal Gate"}
    GATE -->|Out of scope<br/>weather, tickets, toss| REFUSE["Honest Refusal<br/>refused: true"]
    GATE -->|In scope| FACTS["Compute Verified Facts<br/>from SQLite balls"]
    FACTS --> LLM["Optional LLM<br/>(Gemini / Groq / OpenAI)"]
    LLM --> CHECK{"Post-Generation<br/>Numeric Verification"}
    CHECK -->|All numbers match facts| ANS["Return Grounded Answer"]
    CHECK -->|Ungrounded number detected<br/>or no API key| LOCAL["Deterministic Grounded<br/>Fallback Engine"]
    LOCAL --> ANS
```

---

## Features

| Category | Capability | Implementation |
| --- | --- | --- |
| **Auth & Roles** | Secure accounts & RBAC | `scrypt` salted password hashing + HMAC-SHA256 Bearer JWT; `signup` always assigns `fan`; server-enforced `admin` role for `/simulate`. |
| **Live Scorecard** | Exact ball-by-ball math | Strictly increasing integer `seq` per delivery; legal-ball overs calculation (wides/no-balls excluded), CRR, target/RRR, batting & bowling cards, Fall of Wickets. |
| **Realtime + Replay** | Fast fan-out & recovery | `/ws?matchId=<id>&since=<seq>` broadcasts to 50 concurrent clients in ~75 ms; reconnect replay sends missed balls strictly in order with zero gaps or duplicates. |
| **Predictions** | Over Run Predictor | Predict `0-5`, `6-10`, or `11+` runs for the next over; locked on the first ball; SQLite `UNIQUE` prevents duplicates; auto-scored (`+10` exact, `+3` adjacent, `0` opposite); live leaderboard. |
| **Fan Chat** | Moderated realtime chat | Per-match WebSocket chat with sliding-window rate limit (`5 messages / 10s` → `429`) and obfuscation-aware moderation (`422`). |
| **AI Commentary & Q&A** | Non-blocking & grounded | Async one-line commentary after ball broadcast, auto-generated **Innings Summary** (3 highlights), and **Ask the match** with refusal gate + numeric verification + voice input. |
| **Horizontal Scale** | Multi-instance ready | Built-in pure-Node Redis RESP Pub/Sub bridge (`REDIS_URL`), `docker-compose.yml`, and WebSocket-aware `nginx.conf`. |
| **PWA & Alerts** | Mobile-first experience | Offline app shell + cached last scorecard (`manifest.json`, `sw.js`), Browser Notification wicket alerts, ARIA live regions, tabular numerals. |

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 6, Lucide Icons, Custom CSS Dark Stadium Theme, PWA Service Worker |
| **Backend** | Node.js 22 (`node:sqlite`), Express 5, TypeScript, `ws` WebSocket Server, CORS |
| **AI Providers** | Gemini (`gemini-2.0-flash`), Groq (`llama-3.1-8b-instant`), OpenAI / OpenRouter, Local Deterministic Engine |
| **Scaling / Infra** | Optional Redis Pub/Sub, Docker + Docker Compose, Nginx, Render Blueprint (`render.yaml`), Vercel (`vercel.json`) |

---

## Project Structure

```text
krikbuzz-live/
├── client/                     # React + Vite + TypeScript PWA frontend
│   ├── public/                 # manifest.json, sw.js, icon.svg
│   ├── src/
│   │   ├── components/         # Scoreboard, ScorecardTab, BallFeed, ChatPanel, AskPanel, PredictionsPanel, ...
│   │   ├── api.ts              # Typed REST client (supports VITE_API_URL or same-origin)
│   │   ├── useMatchSocket.ts   # Reconnecting WebSocket hook with replay sync
│   │   └── vite-env.d.ts       # Vite client ImportMeta env types
│   ├── vercel.json             # SPA rewrites when deploying client/ directly
│   └── vite.config.ts
├── server/                     # Express 5 + ws + SQLite backend
│   ├── src/
│   │   ├── app.ts              # REST API routes + static client/dist serving
│   │   ├── hub.ts              # MatchHub WebSocket server, replay buffer, Redis bridge
│   │   ├── simulator.ts        # Always-live multi-match cricket simulator
│   │   ├── cricket.ts          # Exact scorecard & innings calculator
│   │   ├── ai.ts               # Grounded commentary, summaries, Q&A & numeric guardrails
│   │   ├── predictions.ts      # Prediction locking, scoring & leaderboard
│   │   ├── chat.ts             # Rate limiter & moderation
│   │   ├── auth.ts             # scrypt hashing & JWT middleware
│   │   └── db.ts               # node:sqlite schema, seeding & queries
│   └── tests/                  # Unit & full API/WebSocket contract tests
├── docs/screenshots/           # README screenshots
├── ARCHITECTURE.md             # Detailed data model, diagrams & trade-offs
├── render.yaml                 # Render Blueprint (builds server + client)
├── vercel.json                 # Root Vercel config for client/dist
├── docker-compose.yml          # Multi-instance + Redis + Nginx setup
└── .env.example                # Environment variable template
```

---

## Quick Start

### 1. Install dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 2. Build & run (unified server on port 3000)
```bash
npm run build
npm start
```
Open **http://localhost:3000** — the always-live demo matches automatically begin bowling 1 ball every **2.5 seconds** (6 overs per innings, looping forever with strictly increasing `seq`).

### 3. Development mode (hot reload)
```bash
# Terminal 1 — Backend API & WebSocket
npm run build:server && npm start

# Terminal 2 — Vite Frontend (proxies /api and /ws to :3000)
npm run dev:client
```

### 4. Run tests
```bash
npm test
```
Runs both unit tests (`server/tests/unit.test.ts`) and full API + WebSocket contract tests (`server/tests/contract.test.ts`):
- 50 concurrent WebSocket clients receiving a ball in `< 1s`
- Reconnect replay sending missed balls strictly in order **before** live balls
- Auth & role enforcement (`401` / `403` on `/simulate`)
- Prediction locking, duplicate prevention (`409`), scoring (`10` / `3` / `0`), and leaderboard
- Chat moderation (`422`), rate limit (`429`), and realtime broadcast
- Grounded "Ask the match" answers + refusal of unanswerable questions

---

## Deployment

### Render (Unified Fullstack — API + WebSocket + Frontend)
This repo includes [render.yaml](render.yaml), which builds **both** `server` and `client` (`--include=dev` ensures TypeScript and `@types/*` install even with `NODE_ENV=production`) and serves the full UI + API from a single URL:
- **Build Command:** `npm --prefix server install --include=dev && npm --prefix server run build && npm --prefix client install --include=dev && npm --prefix client run build`
- **Start Command:** `npm --prefix server start`
- **Health Check Path:** `/api/health`
- **Node Version:** `22` (required for `node:sqlite`)

### Vercel (Separate CDN Frontend)
Import the repo with **Root Directory** left blank (uses root [vercel.json](vercel.json)) and add:
```env
VITE_API_URL=https://<your-render-service>.onrender.com
```
*(Without a trailing slash. Redeploy if changed later, since Vite embeds `VITE_API_URL` at build time.)*

---

## Environment Variables

Copy `.env.example` to `.env` to customize locally (all LLM and Redis settings are optional):

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP & WebSocket server port (`10000` on Render) |
| `JWT_SECRET` | *(dev fallback)* | Secret for signing Bearer JWTs (auto-generated on Render) |
| `DB_PATH` | `./data/krikbuzz.sqlite` | SQLite database file location |
| `ADMIN_EMAIL` | `admin@krikbuzz.live` | Default seeded admin login email |
| `ADMIN_PASSWORD` | `admin123` | Default seeded admin login password |
| `DEMO_ENABLED` | `true` | Enable always-live simulated matches |
| `DEMO_BALL_INTERVAL_MS` | `2500` | Interval between simulated deliveries (ms) |
| `DEMO_OVERS` | `6` | Overs per simulated innings |
| `GEMINI_API_KEY` | — | Optional Gemini key (`GEMINI_MODEL=gemini-2.0-flash`) |
| `GROQ_API_KEY` | — | Optional Groq key (`GROQ_MODEL=llama-3.1-8b-instant`) |
| `OPENAI_API_KEY` | — | Optional OpenAI/OpenRouter key (`OPENAI_BASE_URL`, `OPENAI_MODEL`) |
| `REDIS_URL` | — | Optional Redis URL for multi-instance WebSocket Pub/Sub |

> **Default Admin Drawer Login:** `admin@krikbuzz.live` / `admin123` (override via env vars in production).

---

## API Reference

| Method & Path | Auth | Description |
| --- | --- | --- |
| `GET /api/health` | Public | Server health, instance ID, LLM provider, connected WS clients |
| `POST /api/auth/signup` | Public | `{ email, password, name }` → `201 { token, user }` (always `fan`) |
| `POST /api/auth/login` | Public | `{ email, password }` → `200 { token, user }` |
| `GET /api/auth/me` | Bearer | Authenticated user profile |
| `GET /api/matches` | Public | Live, upcoming, and completed matches |
| `GET /api/standings` | Public | Points table (P, W, L, NRR, PTS, form) & T20 team rankings |
| `GET /api/matches/:id` | Public | Match details + full computed scorecard |
| `GET /api/matches/:id/balls?since=<seq>` | Public | Deliveries strictly after `seq`, ordered ascending |
| `WS /ws?matchId=<id>&since=<seq>` | Public | Replays missed balls first, then live JSON events |
| `POST /api/matches/:id/predictions` | Bearer | `{ innings, over, bucket: "0-5" \| "6-10" \| "11+" }` |
| `GET /api/matches/:id/predictions` | Bearer | Current user's predictions |
| `GET /api/matches/:id/leaderboard` | Public | Ranked prediction leaderboard |
| `GET /api/matches/:id/chat` | Public | Recent match chat history |
| `POST /api/matches/:id/chat` | Bearer | `{ text }` (`5/10s` rate limit → `429`, abuse → `422`) |
| `POST /api/matches/:id/ask` | Optional | `{ question }` → `{ answer, grounded, refused, provider }` |
| `POST /api/matches/:id/simulate` | Admin | `{ outcome?, count?, action?: "step"\|"pause"\|"resume"\|"reset" }` |

---

## Test Logins & Roles

| Role | Email | Password | Permissions |
| --- | --- | --- | --- |
| **Admin** *(seeded)* | `admin@krikbuzz.live` | `admin123` | Full access including Admin Drawer & `POST /api/matches/:id/simulate` (override via `ADMIN_EMAIL` / `ADMIN_PASSWORD`). |
| **Fan** *(self-signup)* | Any email via **Sign up** | Any password (6+ chars) | Predictions, fan chat, Ask AI. `POST /api/auth/signup` always enforces `role: "fan"`. |

---

## AI Usage Log

| Area | How AI Was Used |
| --- | --- |
| **Runtime App AI** | Non-blocking one-line commentary, end-of-innings summaries, moderation support, and grounded "Ask the match" Q&A (`server/src/ai.ts`). Uses optional Gemini (`gemini-2.0-flash`), Groq (`llama-3.1-8b-instant`), or OpenAI/OpenRouter keys with a pre-LLM refusal gate, post-generation numeric verification guardrail, and deterministic zero-key fallback engine. |
| **Development & Debugging** | AI coding assistant helped scaffold the TypeScript Express/WebSocket/React architecture, resolve Render `NODE_ENV=production` TypeScript build (`--include=dev`) and missing `client/src/vite-env.d.ts` issues, and configure unified Render + split Vercel deployments. |
| **Docs & Verification** | AI assistant captured live deployment screenshots, wrote Mermaid architecture/sequence/ER diagrams in `README.md` and `ARCHITECTURE.md`, and audited endpoints, visibility, secret patterns, and unauthenticated live health checks. |

---

## License

Built for real-time cricket fans. Feel free to explore, fork, and adapt.
