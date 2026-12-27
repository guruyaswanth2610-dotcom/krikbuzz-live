import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { askTheMatch } from './ai';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  signToken,
  verifyPassword,
} from './auth';
import { SlidingWindowRateLimiter, postChatMessage } from './chat';
import { config } from './config';
import { computeScorecard } from './cricket';
import type { Database } from './db';
import type { MatchHub } from './hub';
import { placePrediction } from './predictions';
import type { MatchSimulator } from './simulator';
import type { BallOutcome } from './types';

const ALLOWED_OUTCOMES = new Set<BallOutcome>([
  '0',
  '1',
  '2',
  '3',
  '4',
  '6',
  'W',
  'Wd',
  'Nb',
]);

function paramStr(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || '' : value || '';
}

export function createApp(
  db: Database,
  hub: MatchHub,
  simulator: MatchSimulator,
): express.Express {
  const app = express();
  const chatLimiter = new SlidingWindowRateLimiter(
    config.chatRateLimitMax,
    config.chatRateLimitWindowMs,
  );

  app.use(cors());
  app.use(express.json({ limit: '256kb' }));

  // ========================================================================
  // Health Check
  // ========================================================================
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      instanceId: config.instanceId,
      llmProvider: config.llmProvider,
      connectedClients: hub.getClientCount(),
      redisEnabled: Boolean(config.redisUrl),
      timestamp: new Date().toISOString(),
    });
  });

  // ========================================================================
  // Auth (M1)
  // ========================================================================
  app.post('/api/auth/signup', (req, res) => {
    const { email, password, name } = req.body || {};
    if (
      typeof email !== 'string' ||
      !email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      res.status(400).json({ error: 'Valid email is required' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res
        .status(400)
        .json({ error: 'Password must be at least 6 characters' });
      return;
    }
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters' });
      return;
    }

    const existing = db.getUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'Email is already registered' });
      return;
    }

    // Security: signup always creates 'fan' role regardless of request body!
    const user = db.createUser({ email, password, name, role: 'fan' });
    const token = signToken(user);
    res.status(201).json({ token, user });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }
    const userRow = db.getUserByEmail(email);
    if (!userRow || !verifyPassword(password, userRow.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    const user = {
      id: userRow.id,
      email: userRow.email,
      name: userRow.name,
      role: userRow.role,
      createdAt: userRow.createdAt,
    };
    const token = signToken(user);
    res.json({ token, user });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    const fresh = db.getUserById(req.user!.id);
    if (!fresh) {
      res.status(401).json({ error: 'User not found' });
      return;
    }
    res.json({ user: fresh });
  });

  // ========================================================================
  // Matches & Live Feed (M2)
  // ========================================================================
  app.get('/api/matches', (_req, res) => {
    const matches = db.listMatches().map((match) => {
      if (match.status === 'upcoming' || (match.status === 'completed' && !match.isDemo)) {
        return {
          ...match,
          scorecard: null,
          lastSeq: 0,
        };
      }
      const cycleBalls = db.getCycleBalls(match.id, match.currentCycle);
      const summaries = db.getInningsSummaries(match.id, match.currentCycle);
      const scorecard = computeScorecard(match, cycleBalls, summaries);
      return {
        ...match,
        scorecard,
        lastSeq: db.getLastSeq(match.id),
      };
    });
    res.json({ matches });
  });

  app.get('/api/standings', (req, res) => {
    const { years } = db.getLeaguesCatalog();
    const yearRaw = Number(req.query.year || 2026);
    const year = years.includes(yearRaw) ? yearRaw : 2026;
    const category = req.query.category === 'icc' ? 'icc' : 'ipl';

    const iplData = db.getLeagueStandings('IPL', year);
    const iplRankings = iplData.standings.map((t) => {
      const winPct = t.played > 0 ? Math.round((t.won / t.played) * 100) : 0;
      const rating = Math.round(
        Math.max(
          60,
          Math.min(
            150,
            100 + t.points * 2.2 + t.netRunRate * 14 + (t.played > 0 ? (winPct - 50) * 0.18 : 0),
          ),
        ),
      );
      return {
        rank: t.rank,
        team: t.team,
        short: t.short,
        flag: null,
        rating,
        winPct,
        points: t.points,
        netRunRate: t.netRunRate,
        played: t.played,
        won: t.won,
        avgScore: t.played > 0 ? 178 + Math.round(t.netRunRate * 12) : 0,
        form: t.form,
      };
    });

    const icc = db.getTournamentStandings('icc');
    const activeStandings = category === 'icc' ? icc.standings : iplData.standings;
    const activeRankings = category === 'icc' ? icc.rankings : iplRankings;

    res.json({
      tournament:
        category === 'icc'
          ? 'ICC International Standings 2026'
          : `IPL ${year} Points Table`,
      season: String(year),
      year,
      availableYears: years,
      standings: activeStandings,
      rankings: activeRankings,
      ipl: {
        tournament: `IPL ${year} Points Table`,
        year,
        availableYears: years,
        champion: iplData.champion,
        standings: iplData.standings,
        rankings: iplRankings,
      },
      icc: {
        tournament: 'ICC International Standings 2026',
        standings: icc.standings,
        rankings: icc.rankings,
      },
    });
  });

  app.get('/api/leagues', (_req, res) => {
    res.json(db.getLeaguesCatalog());
  });

  app.get('/api/leagues/:code/standings', (req, res) => {
    const code = paramStr(req.params.code).toUpperCase();
    const { leagues, years } = db.getLeaguesCatalog();
    const league = leagues.find((l) => l.code === code);
    if (!league) {
      res.status(404).json({ error: `League not found: ${code}` });
      return;
    }
    const yearRaw = Number(req.query.year || years[0]);
    const year = years.includes(yearRaw) ? yearRaw : years[0];
    const data = db.getLeagueStandings(code, year);
    res.json({
      league,
      year,
      availableYears: years,
      champion: data.champion,
      standings: data.standings,
      matches: data.matches,
    });
  });

  app.get('/api/matches/:id', (req, res) => {
    const match = db.getMatch(req.params.id);
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    const cycleBalls = db.getCycleBalls(match.id, match.currentCycle);
    const summaries = db.getInningsSummaries(match.id, match.currentCycle);
    const scorecard = computeScorecard(match, cycleBalls, summaries);
    res.json({
      match,
      scorecard,
      lastSeq: db.getLastSeq(match.id),
    });
  });

  app.get('/api/matches/:id/balls', (req, res) => {
    const match = db.getMatch(req.params.id);
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    const sinceRaw = req.query.since;
    const since =
      typeof sinceRaw === 'string' && sinceRaw !== '' && Number.isFinite(Number(sinceRaw))
        ? Math.max(0, Math.floor(Number(sinceRaw)))
        : 0;
    const limitRaw = req.query.limit;
    const limit =
      typeof limitRaw === 'string' && Number.isFinite(Number(limitRaw))
        ? Math.max(1, Math.min(1000, Math.floor(Number(limitRaw))))
        : 500;
    const balls = db.getBallsSince(match.id, since, limit);
    res.json({
      matchId: match.id,
      since,
      lastSeq: db.getLastSeq(match.id),
      balls,
    });
  });

  // ========================================================================
  // Predictions & Leaderboard (M4)
  // ========================================================================
  app.post('/api/matches/:id/predictions', requireAuth, (req, res) => {
    const result = placePrediction(
      db,
      paramStr(req.params.id),
      req.user!.id,
      req.body || {},
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ prediction: result.prediction });
  });

  app.get('/api/matches/:id/predictions', requireAuth, (req, res) => {
    const match = db.getMatch(paramStr(req.params.id));
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    const predictions = db.getUserPredictions(match.id, req.user!.id);
    res.json({ matchId: match.id, predictions });
  });

  app.get('/api/matches/:id/leaderboard', (req, res) => {
    const match = db.getMatch(req.params.id);
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    const leaderboard = db.getLeaderboard(match.id);
    res.json({ matchId: match.id, leaderboard });
  });

  // ========================================================================
  // Fan Chat (M5)
  // ========================================================================
  app.get('/api/matches/:id/chat', (req, res) => {
    const match = db.getMatch(req.params.id);
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    const messages = db.getRecentChat(match.id, 60);
    res.json({ matchId: match.id, messages });
  });

  app.post('/api/matches/:id/chat', requireAuth, async (req, res) => {
    const result = await postChatMessage(
      db,
      hub,
      chatLimiter,
      paramStr(req.params.id),
      req.user!,
      req.body?.text,
    );
    if (!result.ok) {
      if (result.retryAfterSeconds) {
        res.setHeader('Retry-After', String(result.retryAfterSeconds));
      }
      res.status(result.status).json({
        error: result.error,
        reason: result.reason,
        moderated: result.moderated,
      });
      return;
    }
    res.status(201).json({ message: result.message });
  });

  // ========================================================================
  // Ask the Match (M6b)
  // ========================================================================
  app.post('/api/matches/:id/ask', optionalAuth, async (req, res) => {
    const match = db.getMatch(paramStr(req.params.id));
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    const question =
      typeof req.body?.question === 'string' ? req.body.question : '';
    const cycleBalls = db.getCycleBalls(match.id, match.currentCycle);
    const result = await askTheMatch(match, cycleBalls, question);
    res.json(result);
  });

  // ========================================================================
  // Admin Simulation Control (M1)
  // ========================================================================
  app.post('/api/matches/:id/simulate', requireAdmin, (req, res) => {
    const match = db.getMatch(paramStr(req.params.id));
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }

    const action = req.body?.action;
    if (action === 'pause') {
      db.setMatchPaused(match.id, true);
      res.json({ status: 'paused', paused: true, matchId: match.id });
      return;
    }
    if (action === 'resume') {
      db.setMatchPaused(match.id, false);
      res.json({ status: 'running', paused: false, matchId: match.id });
      return;
    }
    if (action === 'reset') {
      const scorecard = simulator.resetCycle(match.id);
      res.json({ status: 'reset', matchId: match.id, scorecard });
      return;
    }

    const outcomeRaw = req.body?.outcome;
    let forcedOutcome: BallOutcome | undefined;
    if (outcomeRaw !== undefined) {
      if (
        typeof outcomeRaw !== 'string' ||
        !ALLOWED_OUTCOMES.has(outcomeRaw as BallOutcome)
      ) {
        res.status(400).json({
          error: `outcome must be one of ${Array.from(ALLOWED_OUTCOMES).join(', ')}`,
        });
        return;
      }
      forcedOutcome = outcomeRaw as BallOutcome;
    }

    const countRaw = req.body?.count;
    const count =
      countRaw !== undefined && Number.isFinite(Number(countRaw))
        ? Math.max(1, Math.min(12, Math.floor(Number(countRaw))))
        : 1;

    try {
      const balls = [];
      let lastScorecard = null;
      for (let i = 0; i < count; i++) {
        const result = simulator.bowlNextBall(match.id, forcedOutcome);
        balls.push(result.ball);
        lastScorecard = result.scorecard;
      }
      res.status(201).json({
        matchId: match.id,
        ball: balls[balls.length - 1],
        balls,
        scorecard: lastScorecard,
      });
    } catch (err) {
      res.status(409).json({
        error: err instanceof Error ? err.message : 'Simulation failed',
      });
    }
  });

  // ========================================================================
  // Serve Built Frontend Static Assets (production / unified server)
  // ========================================================================
  const clientDist = path.resolve(__dirname, '../../../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get(/^(?!\/api(?:\/|$)|\/ws(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  // Error handler
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error('[api] unhandled error:', err);
      res.status(500).json({ error: 'Internal server error' });
    },
  );

  return app;
}
