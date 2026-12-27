import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import WebSocket from 'ws';
import { createApp } from '../src/app';
import { config } from '../src/config';
import { Database } from '../src/db';
import { MatchHub } from '../src/hub';
import { MatchSimulator } from '../src/simulator';

let db: Database;
let hub: MatchHub;
let simulator: MatchSimulator;
let server: http.Server;
let baseUrl: string;
let wsUrl: string;
let adminToken: string;
let fanToken: string;
let fan2Token: string;

async function jsonReq(
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data, headers: res.headers };
}

function connectWs(
  query: string,
): Promise<{
  ws: WebSocket;
  messages: Array<Record<string, unknown>>;
  waitFor: (
    predicate: (msg: Record<string, unknown>) => boolean,
    timeoutMs?: number,
  ) => Promise<Record<string, unknown>>;
}> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${wsUrl}${query}`);
    const messages: Array<Record<string, unknown>> = [];
    const waiters: Array<{
      predicate: (msg: Record<string, unknown>) => boolean;
      resolve: (msg: Record<string, unknown>) => void;
    }> = [];

    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      messages.push(msg);
      for (let i = waiters.length - 1; i >= 0; i--) {
        if (waiters[i].predicate(msg)) {
          const w = waiters.splice(i, 1)[0];
          w.resolve(msg);
        }
      }
    });

    ws.on('open', () => {
      resolve({
        ws,
        messages,
        waitFor: (predicate, timeoutMs = 4000) => {
          const existing = messages.find(predicate);
          if (existing) return Promise.resolve(existing);
          return new Promise((res, rej) => {
            const timer = setTimeout(
              () => rej(new Error(`WS waitFor timed out after ${timeoutMs}ms`)),
              timeoutMs,
            );
            waiters.push({
              predicate,
              resolve: (m) => {
                clearTimeout(timer);
                res(m);
              },
            });
          });
        },
      });
    });

    ws.on('error', reject);
  });
}

describe('Krikbuzz Live Contract & Realtime Tests', () => {
  before(async () => {
    db = new Database(':memory:');
    hub = new MatchHub(db);
    simulator = new MatchSimulator(db, hub);
    const app = createApp(db, hub, simulator);
    server = http.createServer(app);
    hub.attach(server);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}`;
    wsUrl = `ws://127.0.0.1:${addr.port}/ws`;
  });

  after(async () => {
    simulator.stop();
    hub.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    db.close();
  });

  it('GET /api/health returns ok', async () => {
    const res = await jsonReq('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
  });

  it('auth signup, login, and server-side role enforcement', async () => {
    // Signup ignores spoofed role='admin'
    const signup = await jsonReq('/api/auth/signup', {
      method: 'POST',
      body: {
        email: 'rohit.fan@example.com',
        password: 'password123',
        name: 'Aarav',
        role: 'admin',
      },
    });
    assert.equal(signup.status, 201);
    assert.ok(signup.data.token);
    assert.equal(signup.data.user.role, 'fan');
    fanToken = signup.data.token;

    const signup2 = await jsonReq('/api/auth/signup', {
      method: 'POST',
      body: {
        email: 'virat.fan@example.com',
        password: 'password123',
        name: 'Diya',
      },
    });
    assert.equal(signup2.status, 201);
    fan2Token = signup2.data.token;

    // Duplicate email rejected
    const dup = await jsonReq('/api/auth/signup', {
      method: 'POST',
      body: {
        email: 'rohit.fan@example.com',
        password: 'password123',
        name: 'Aarav',
      },
    });
    assert.equal(dup.status, 409);

    // Login as seeded admin
    const adminLogin = await jsonReq('/api/auth/login', {
      method: 'POST',
      body: {
        email: config.adminEmail,
        password: config.adminPassword,
      },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');
    adminToken = adminLogin.data.token;

    // Fan cannot call simulate (403); anonymous gets 401
    const unauthSim = await jsonReq('/api/matches/demo/simulate', {
      method: 'POST',
      body: { outcome: '4' },
    });
    assert.equal(unauthSim.status, 401);

    const fanSim = await jsonReq('/api/matches/demo/simulate', {
      method: 'POST',
      body: { outcome: '4' },
      token: fanToken,
    });
    assert.equal(fanSim.status, 403);
  });

  it('predictions: lock enforcement, no double predictions, exact & adjacent scoring, leaderboard', async () => {
    // Predict over 1 before any ball is bowled
    const p1 = await jsonReq('/api/matches/demo/predictions', {
      method: 'POST',
      body: { innings: 1, over: 1, bucket: '6-10' },
      token: fanToken,
    });
    assert.equal(p1.status, 201);

    // Double prediction rejected
    const p1Dup = await jsonReq('/api/matches/demo/predictions', {
      method: 'POST',
      body: { innings: 1, over: 1, bucket: '11+' },
      token: fanToken,
    });
    assert.equal(p1Dup.status, 409);

    // Fan 2 predicts adjacent bucket
    const p2 = await jsonReq('/api/matches/demo/predictions', {
      method: 'POST',
      body: { innings: 1, over: 1, bucket: '11+' },
      token: fan2Token,
    });
    assert.equal(p2.status, 201);

    // Admin bowls first ball of over 1 (1 run) -> over 1 is now LOCKED
    const b1 = await jsonReq('/api/matches/demo/simulate', {
      method: 'POST',
      body: { outcome: '1' },
      token: adminToken,
    });
    assert.equal(b1.status, 201);

    // Late prediction for over 1 must fail with 409
    const lateUser = await jsonReq('/api/auth/signup', {
      method: 'POST',
      body: { email: 'late@example.com', password: 'password123', name: 'Late' },
    });
    const latePred = await jsonReq('/api/matches/demo/predictions', {
      method: 'POST',
      body: { innings: 1, over: 1, bucket: '6-10' },
      token: lateUser.data.token,
    });
    assert.equal(latePred.status, 409);

    // Finish over 1 with 5 more singles (total = 6 runs -> bucket "6-10")
    const rest = await jsonReq('/api/matches/demo/simulate', {
      method: 'POST',
      body: { outcome: '1', count: 5 },
      token: adminToken,
    });
    assert.equal(rest.status, 201);
    assert.equal(rest.data.scorecard.overs, '1.0');
    assert.equal(rest.data.scorecard.runs, 6);

    // Verify leaderboard: Aarav (6-10 exact = 10 pts), Diya (11+ adjacent = 3 pts)
    const lb = await jsonReq('/api/matches/demo/leaderboard');
    assert.equal(lb.status, 200);
    assert.equal(lb.data.leaderboard[0].name, 'Aarav');
    assert.equal(lb.data.leaderboard[0].points, 10);
    assert.equal(lb.data.leaderboard[1].name, 'Diya');
    assert.equal(lb.data.leaderboard[1].points, 3);
  });

  it('GET /api/matches/:id/balls?since=<seq> returns missed balls in order', async () => {
    const res = await jsonReq('/api/matches/demo/balls?since=3');
    assert.equal(res.status, 200);
    assert.equal(res.data.balls.length, 3);
    assert.deepEqual(
      res.data.balls.map((b: { seq: number }) => b.seq),
      [4, 5, 6],
    );
  });

  it('WebSocket 50-client fan-out delivers every ball to every client within 1s', async () => {
    const clients = await Promise.all(
      Array.from({ length: 50 }, () => connectWs('?matchId=demo')),
    );
    try {
      const start = Date.now();
      const simRes = await jsonReq('/api/matches/demo/simulate', {
        method: 'POST',
        body: { outcome: '4' },
        token: adminToken,
      });
      assert.equal(simRes.status, 201);
      const expectedSeq = simRes.data.ball.seq as number;

      await Promise.all(
        clients.map((c) =>
          c.waitFor(
            (m) => m.type === 'ball' && m.seq === expectedSeq,
            1000,
          ),
        ),
      );
      const elapsed = Date.now() - start;
      assert.ok(elapsed < 1000, `50-client fan-out took ${elapsed}ms (>= 1000ms)`);
    } finally {
      for (const c of clients) c.ws.close();
    }
  });

  it('WebSocket reconnect replay sends missed balls in order BEFORE live balls', async () => {
    const client = await connectWs('?matchId=demo&since=2');
    try {
      await client.waitFor((m) => m.type === 'replay_complete');
      const replayedSeqs = client.messages
        .filter((m) => m.type === 'ball')
        .map((m) => m.seq);
      assert.deepEqual(replayedSeqs, [3, 4, 5, 6, 7]);

      // Now receive a live ball right after replay
      const simRes = await jsonReq('/api/matches/demo/simulate', {
        method: 'POST',
        body: { outcome: '6' },
        token: adminToken,
      });
      const liveSeq = simRes.data.ball.seq as number;
      const liveMsg = await client.waitFor(
        (m) => m.type === 'ball' && m.seq === liveSeq,
      );
      assert.equal(liveMsg.seq, 8);
      assert.equal(liveMsg.replayed, undefined);

      // Verify strict increasing order with no duplicates
      const allBallSeqs = client.messages
        .filter((m) => m.type === 'ball')
        .map((m) => Number(m.seq));
      assert.deepEqual(allBallSeqs, [3, 4, 5, 6, 7, 8]);
    } finally {
      client.ws.close();
    }
  });

  it('chat: realtime broadcast, AI moderation returns 422, rate limit returns 429', async () => {
    const wsClient = await connectWs('?matchId=demo');
    try {
      // Abusive message -> 422
      const abusive = await jsonReq('/api/matches/demo/chat', {
        method: 'POST',
        body: { text: 'fuck this umpire you are an idiot' },
        token: fanToken,
      });
      assert.equal(abusive.status, 422);
      assert.equal(abusive.data.moderated, true);

      // Send 4 valid messages quickly (1 already counted against rate limit above?
      // Check: limiter runs before moderation, so 5th call is 4 more allowed? Wait:
      // 1st (abusive) counted as #1; next 4 count as #2,#3,#4,#5; next is #6 -> 429!)
      for (let i = 1; i <= 4; i++) {
        const ok = await jsonReq('/api/matches/demo/chat', {
          method: 'POST',
          body: { text: `Go Mumbai! Cheer #${i}` },
          token: fanToken,
        });
        assert.equal(ok.status, 201);
        const wsMsg = await wsClient.waitFor(
          (m) =>
            m.type === 'chat' &&
            (m.message as { text?: string })?.text === `Go Mumbai! Cheer #${i}`,
        );
        assert.ok(wsMsg);
      }

      // 6th message inside 10s window -> 429
      const limited = await jsonReq('/api/matches/demo/chat', {
        method: 'POST',
        body: { text: 'Too fast!' },
        token: fanToken,
      });
      assert.equal(limited.status, 429);
    } finally {
      wsClient.ws.close();
    }
  });

  it('ask the match: grounded stats and honest refusal on unknown questions', async () => {
    const topScorer = await jsonReq('/api/matches/demo/ask', {
      method: 'POST',
      body: { question: 'Who is the top scorer?' },
    });
    assert.equal(topScorer.status, 200);
    assert.equal(topScorer.data.refused, false);
    assert.match(topScorer.data.answer, /top scorer/i);

    const scoreQ = await jsonReq('/api/matches/demo/ask', {
      method: 'POST',
      body: { question: 'What is the current score?' },
    });
    assert.equal(scoreQ.status, 200);
    assert.match(scoreQ.data.answer, /16\/0/);

    const refuseQ = await jsonReq('/api/matches/demo/ask', {
      method: 'POST',
      body: { question: 'What is the weather forecast and ticket price?' },
    });
    assert.equal(refuseQ.status, 200);
    assert.equal(refuseQ.data.refused, true);
    assert.match(refuseQ.data.answer, /can't answer/i);
  });

  it('GET /api/matches and GET /api/standings return IPL (10 teams, 2023-2027) + ICC matches with flags', async () => {
    const matchesRes = await jsonReq('/api/matches');
    assert.equal(matchesRes.status, 200);
    const list = matchesRes.data.matches as Array<{
      id: string;
      status: string;
      category?: string;
      teamAFlag?: string | null;
      teamBFlag?: string | null;
      format?: string;
    }>;
    assert.equal(list[0].id, 'demo');
    const liveMatches = list.filter((m) => m.status === 'live' || m.status === 'innings_break');
    assert.ok(liveMatches.length >= 4, `Expected at least 4 live matches, got ${liveMatches.length}`);
    assert.ok(list.some((m) => m.status === 'upcoming'));
    assert.ok(list.some((m) => m.status === 'completed'));
    const iccMatches = list.filter((m) => m.category === 'icc');
    assert.ok(iccMatches.length >= 6);
    assert.ok(iccMatches.every((m) => Boolean(m.teamAFlag && m.teamBFlag)));
    assert.ok(iccMatches.some((m) => m.format === 'T20I'));
    assert.ok(iccMatches.some((m) => m.format === 'ODI'));
    assert.ok(iccMatches.some((m) => m.format === 'TEST'));

    const stRes = await jsonReq('/api/standings?year=2024');
    assert.equal(stRes.status, 200);
    assert.equal(stRes.data.standings.length, 10);
    assert.equal(stRes.data.rankings.length, 10);
    assert.equal(stRes.data.ipl.champion, 'Kolkata Knight Riders');
    assert.deepEqual(stRes.data.availableYears, [2027, 2026, 2025, 2024, 2023]);
    assert.ok(stRes.data.icc.standings.length >= 6);
    assert.ok(stRes.data.icc.standings.every((s: { flag?: string }) => Boolean(s.flag)));
    // Verify standings sorted by points desc, then NRR desc
    for (let i = 1; i < stRes.data.standings.length; i++) {
      const prev = stRes.data.standings[i - 1];
      const curr = stRes.data.standings[i];
      assert.ok(
        prev.points > curr.points ||
          (prev.points === curr.points && prev.netRunRate >= curr.netRunRate),
      );
    }
    assert.equal(stRes.data.standings[0].qualified, true);
    assert.equal(stRes.data.standings[4].qualified, false);

    // 2027 pre-season lists all 10 IPL teams with 0 played
    const st2027 = await jsonReq('/api/standings?year=2027');
    assert.equal(st2027.status, 200);
    assert.equal(st2027.data.standings.length, 10);
    assert.equal(st2027.data.standings[0].played, 0);

    // Query parameter ?category=icc returns ICC table at top level
    const iccOnly = await jsonReq('/api/standings?category=icc');
    assert.equal(iccOnly.status, 200);
    assert.equal(iccOnly.data.standings[0].flag, 'IND');
  });

  it('GET /api/leagues and GET /api/leagues/:code/standings return Men & Women leagues with 2023-2027 tables', async () => {
    const catalog = await jsonReq('/api/leagues');
    assert.equal(catalog.status, 200);
    const codes = (catalog.data.leagues as Array<{ code: string }>).map((l) => l.code);
    for (const required of ['IPL', 'WPL', 'SA20', 'SA20W', 'BBL', 'WBBL', 'MLC', 'WMLC']) {
      assert.ok(codes.includes(required), `Missing league ${required}`);
    }
    assert.deepEqual(catalog.data.years, [2027, 2026, 2025, 2024, 2023]);

    const ipl2023 = await jsonReq('/api/leagues/IPL/standings?year=2023');
    assert.equal(ipl2023.status, 200);
    assert.equal(ipl2023.data.year, 2023);
    assert.equal(ipl2023.data.standings.length, 10);
    assert.equal(ipl2023.data.champion, 'Chennai Super Kings');

    const ipl2025 = await jsonReq('/api/leagues/IPL/standings?year=2025');
    assert.equal(ipl2025.status, 200);
    assert.equal(ipl2025.data.champion, 'Royal Challengers Bengaluru');

    const wmlc2026 = await jsonReq('/api/leagues/WMLC/standings?year=2026');
    assert.equal(wmlc2026.status, 200);
    assert.equal(wmlc2026.data.league.gender, 'women');
    assert.ok(wmlc2026.data.standings.length >= 5);
    assert.ok(wmlc2026.data.matches.length >= 1);

    const missing = await jsonReq('/api/leagues/UNKNOWN/standings');
    assert.equal(missing.status, 404);
  });
});
