# Krikbuzz Live

A real-time, mobile-first cricket match centre built with **Node.js + TypeScript + Express + `ws` + SQLite (`node:sqlite`)** and **React + Vite + TypeScript (PWA)**.

## Features Implemented

| Requirement | Status | Implementation |
| --- | --- | --- |
| **M1 Auth & Roles** | Done | `scrypt` salted password hashing + HMAC-SHA256 Bearer JWT; server-enforced `fan` and `admin` roles (`signup` always assigns `fan`). |
| **M2 Live Feed & Scorecard** | Done | Every delivery persisted with a strictly increasing integer `seq`. Exact scorecard computed from deliveries: runs, wickets, overs (legal balls only — wides/no-balls excluded), CRR, target/RRR, batting & bowling cards, Fall of Wickets. |
| **M3 Realtime + Replay** | Done | `/ws?matchId=<id>&since=<seq>` fans out every ball in milliseconds (**75 ms for 50 clients** in automated test). Reconnecting clients receive every missed ball strictly in order **before** queued live balls, with zero gaps or duplicates. |
| **M4 Predictions & Leaderboard** | Done | Predict next over runs (`0-5`, `6-10`, `11+`). Locked as soon as the first ball of that over is bowled; SQLite `UNIQUE` constraint prevents double predictions; auto-scored (+10 exact, +3 adjacent, 0 opposite); live WebSocket leaderboard. |
| **M5 Fan Chat** | Done | Realtime per-match chat, sliding-window rate limit (`5 messages / 10s` → HTTP `429`), AI + obfuscation-aware moderation blocking abuse with HTTP `422`. |
| **M6 AI Features** | Done | **(a)** Non-blocking one-line commentary generated asynchronously after each ball is broadcast. **(b)** Grounded "Ask the match" answering strictly from stored DB facts with refusal gate and post-generation numeric verification guardrail. Works with Gemini, Groq, OpenAI/OpenRouter, or zero-key deterministic fallback. |
| **M7 Product Quality** | Done | Mobile-first responsive dark stadium UI, loading/empty/error states, ARIA live regions, keyboard focus rings, tabular numerals. |
| **G1 Horizontal Scale** | Done | Built-in pure-Node Redis RESP Pub/Sub bridge activated via `REDIS_URL` + `docker-compose.yml` + `nginx.conf` (2 instances behind WebSocket-aware proxy). |
| **G2 AI Innings Summary** | Done | Auto-generates an innings summary with 3 grounded highlights when an innings finishes and pushes it live over WebSocket. |
| **Bonus: PWA Offline** | Done | `manifest.json` + service worker (`sw.js`) caches app shell and last match scorecard for offline viewing. |
| **Bonus: Wicket Alerts** | Done | Browser Notification API toggle pushes instant wicket alerts. |
| **Bonus: Voice Ask** | Done | Web Speech API microphone input directly inside "Ask the match". |

---

## Quick Start

### 1. Install dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 2. Build & run (single unified server on port 3000)
```bash
npm run build
npm start
```
Open **http://localhost:3000** in your browser.
The **always-live demo match** (`id: "demo"`) automatically starts bowling 1 ball every **2.5 seconds** (6 overs per innings, looping forever with strictly increasing `seq`).

### 3. Development mode (hot reload frontend)
```bash
# Terminal 1
npm run build:server && npm start
# Terminal 2
npm run dev:client
```
Frontend runs at `http://localhost:5173` and proxies `/api` and `/ws` to `:3000`.

### 4. Run Tests
```bash
npm test
```
Runs both unit tests (`server/tests/unit.test.ts`) and full API + WebSocket contract tests (`server/tests/contract.test.ts`), including:
- 50 concurrent WebSocket clients receiving a ball in `< 1s`
- Reconnect replay sending missed balls in order **before** live balls
- Auth & role enforcement (`401` / `403` on `/simulate`)
- Prediction locking, duplicate prevention (`409`), scoring (`10` / `3` / `0`), leaderboard
- Chat moderation (`422`), rate limit (`429`), realtime broadcast
- Grounded "Ask the match" answers + refusal of unanswerable questions

### Default Admin Credentials (for `/simulate` & UI Admin Drawer)
- Email: `admin@krikbuzz.live`
- Password: `admin123`
*(Override via `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`.)*

### Optional LLM Configuration
Copy `.env.example` to `.env` and set any one of:
- `GEMINI_API_KEY` (default model: `gemini-2.0-flash`)
- `GROQ_API_KEY` (default model: `llama-3.1-8b-instant`)
- `OPENAI_API_KEY` (with optional `OPENAI_BASE_URL` for OpenRouter, etc.)

When no key is set, Krikbuzz Live runs with its fast, zero-hallucination **local-grounded** commentary, moderation, and Q&A engines.

---

## API Contract

| Method & Path | Auth | Description |
| --- | --- | --- |
| `GET /api/health` | Public | `{ "status": "ok", ... }` |
| `POST /api/auth/signup` | Public | `{ email, password, name }` → `201 { token, user }` (always role `fan`) |
| `POST /api/auth/login` | Public | `{ email, password }` → `200 { token, user }` |
| `GET /api/auth/me` | Bearer | Returns authenticated user profile |
| `GET /api/matches` | Public | Lists live, upcoming, and completed tournament matches |
| `GET /api/standings` | Public | Returns tournament points table (P, W, L, NRR, PTS, form) & T20 team rankings |
| `GET /api/matches/:id` | Public | Match details + full scorecard |
| `GET /api/matches/:id/balls?since=<seq>` | Public | `{ balls: [...] }` strictly after `seq`, ordered ascending |
| `WS /ws?matchId=<id>&since=<seq>` | Public | Replays missed balls first, then live JSON events (`type: "ball"`, increasing `seq`) |
| `POST /api/matches/:id/predictions` | Bearer | `{ innings, over, bucket: "0-5" \| "6-10" \| "11+" }` |
| `GET /api/matches/:id/predictions` | Bearer | Current user's predictions |
| `GET /api/matches/:id/leaderboard` | Public | Ranked leaderboard |
| `GET /api/matches/:id/chat` | Public | Recent chat history |
| `POST /api/matches/:id/chat` | Bearer | `{ text }` (5/10s rate limit → `429`, abuse → `422`) |
| `POST /api/matches/:id/ask` | Optional | `{ question }` → `{ answer, grounded, refused, provider }` |
| `POST /api/matches/:id/simulate` | Admin | `{ outcome?, count?, action?: "step"\|"pause"\|"resume"\|"reset" }` |

---

## Architecture & Walkthrough Answers

### 1. How does a reconnecting fan get missed balls without gaps or duplicates?
In `server/src/hub.ts`:
1. Every persisted delivery has a monotonically increasing `(match_id, seq)` (even across looping demo cycles).
2. When a client reconnects to `/ws?matchId=demo&since=<lastSeq>`, the server **atomically registers** the socket into the match room in `replaying = true` mode with an in-memory `pendingLive[]` buffer.
3. The server queries SQLite for all deliveries with `seq > since` ordered `ASC` and sends them immediately with `replayed: true`, updating `state.lastSentSeq`.
4. Any live delivery that arrived *during* the replay query is appended to `pendingLive[]`. Once historical replay finishes, the server flushes `pendingLive[]`, skipping any event with `seq <= state.lastSentSeq` (deduplication), emits `replay_complete`, and flips `replaying = false`.
5. Result: **zero dropped deliveries, zero duplicates, strict ascending `seq` order.**

### 2. How do you stop the AI from inventing stats?
Four layered guardrails in `server/src/ai.ts`:
1. **Computed Facts Snapshot:** Before answering, the server computes every stat (scores, overs, batting/bowling cards, strike rates, economy, extras, fall of wickets) deterministically from stored balls in SQLite — the LLM never reads raw guessable text.
2. **Pre-LLM Refusal Gate:** Questions outside stored match data (weather, tickets, toss, umpires, career stats, ball speeds, personal info) are immediately refused with `refused: true`.
3. **Strict Grounding Prompt:** When an external LLM is enabled, it is instructed to answer strictly from the provided JSON and emit `CANNOT_ANSWER:` when data is missing.
4. **Post-Generation Numeric Verification:** `verifyNumbersGrounded()` extracts every number from the LLM response and checks it exists in the facts JSON. If the model invents even one ungrounded number, the output is discarded and replaced by the verified deterministic answer engine.

### 3. What breaks first at 100,000 concurrent fans (and how to fix it)?
1. **First bottleneck — Single Node process WebSocket fan-out & memory/CPU:** `JSON.stringify(event)` per event is shared, which helps, but looping over 100,000 sockets in one event loop causes GC pauses, head-of-line slow-consumer backpressure, and OS file-descriptor exhaustion (`ulimit -n`).
   - *Fix:* Shard WebSocket gateways horizontally (e.g., 10–20 pods × 5–10k sockets) behind a Layer-4/7 load balancer using Redis Pub/Sub (already implemented in `hub.ts`) or Kafka/NATS.
2. **Second bottleneck — SQLite single-writer lock & synchronous replay reads:** Under 100k simultaneous reconnects (thundering herd after a wicket or network blip), reading missed balls directly from SQLite stalls.
   - *Fix:* Move persistent writes to Postgres + keep the latest match ball ring-buffer (e.g. last 200 balls) in **Redis Streams** for sub-millisecond reconnect replay, with client exponential backoff + random jitter.
3. **Third bottleneck — Per-ball payload size & chat/ask spikes:** Sending the entire `scorecard` object on every ball amplifies egress bandwidth at 100k fans (e.g. 2 KB × 100k = 200 MB per ball!).
   - *Fix:* Broadcast lightweight delta patches (`seq`, `outcome`, `runs`, `wickets`, `overs`), serve full scorecards over CDN-cached HTTP (`Cache-Control: s-maxage=1`), and rate-limit/cache common "Ask the match" queries by `(matchId, lastSeq, normalizedQuestion)`.
