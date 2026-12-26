import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth';
import { config } from './config';
import type {
  BallOutcome,
  BallRecord,
  Bucket,
  ChatMessageRecord,
  ExtraType,
  InningsSummaryRecord,
  LeaderboardEntry,
  MatchRow,
  PredictionRecord,
  UserPublic,
  UserRole,
  UserRow,
} from './types';

function mapUserRow(row: Record<string, unknown>): UserRow {
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: String(row.role) as UserRole,
    passwordHash: String(row.password_hash),
    createdAt: String(row.created_at),
  };
}

function mapMatchRow(row: Record<string, unknown>): MatchRow {
  return {
    id: String(row.id),
    title: String(row.title),
    shortTitle: String(row.short_title),
    teamA: String(row.team_a),
    teamAShort: String(row.team_a_short),
    teamB: String(row.team_b),
    teamBShort: String(row.team_b_short),
    venue: String(row.venue),
    maxOvers: Number(row.max_overs),
    status: String(row.status) as MatchRow['status'],
    currentCycle: Number(row.current_cycle),
    paused: Number(row.paused) === 1,
    isDemo: Number(row.is_demo) === 1,
    createdAt: String(row.created_at),
  };
}

function mapBallRow(row: Record<string, unknown>): BallRecord {
  return {
    id: Number(row.id),
    matchId: String(row.match_id),
    cycle: Number(row.cycle),
    seq: Number(row.seq),
    innings: Number(row.innings) as 1 | 2,
    over: Number(row.over_num),
    ballInOver: Number(row.ball_in_over),
    overBall: String(row.over_ball),
    batter: String(row.batter),
    nonStriker: String(row.non_striker),
    bowler: String(row.bowler),
    runsBat: Number(row.runs_bat),
    extras: Number(row.extras),
    extraType: String(row.extra_type) as ExtraType,
    totalRuns: Number(row.total_runs),
    isLegal: Number(row.is_legal) === 1,
    isWicket: Number(row.is_wicket) === 1,
    wicketType: row.wicket_type ? String(row.wicket_type) : null,
    wicketPlayer: row.wicket_player ? String(row.wicket_player) : null,
    outcome: String(row.outcome) as BallOutcome,
    commentary: row.commentary ? String(row.commentary) : null,
    commentarySource: row.commentary_source
      ? String(row.commentary_source)
      : null,
    createdAt: String(row.created_at),
  };
}

function mapPredictionRow(row: Record<string, unknown>): PredictionRecord {
  return {
    id: Number(row.id),
    matchId: String(row.match_id),
    cycle: Number(row.cycle),
    userId: String(row.user_id),
    innings: Number(row.innings) as 1 | 2,
    over: Number(row.over_num),
    bucket: String(row.bucket) as Bucket,
    status: String(row.status) as 'pending' | 'scored',
    actualRuns: row.actual_runs === null ? null : Number(row.actual_runs),
    actualBucket: row.actual_bucket
      ? (String(row.actual_bucket) as Bucket)
      : null,
    points: row.points === null ? null : Number(row.points),
    createdAt: String(row.created_at),
    scoredAt: row.scored_at ? String(row.scored_at) : null,
  };
}

function mapInningsSummaryRow(
  row: Record<string, unknown>,
): InningsSummaryRecord {
  let highlights: string[] = [];
  try {
    highlights = JSON.parse(String(row.highlights_json || '[]'));
  } catch {
    highlights = [];
  }
  return {
    matchId: String(row.match_id),
    cycle: Number(row.cycle),
    innings: Number(row.innings) as 1 | 2,
    team: String(row.team),
    summary: String(row.summary),
    highlights,
    totalRuns: Number(row.total_runs),
    wickets: Number(row.wickets),
    overs: String(row.overs),
    runRate: Number(row.run_rate),
    createdAt: String(row.created_at),
  };
}

export class Database {
  private db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    this.db = new DatabaseSync(dbPath);
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
    this.seedDefaults();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('fan', 'admin')) DEFAULT 'fan',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS matches (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        short_title TEXT NOT NULL,
        team_a TEXT NOT NULL,
        team_a_short TEXT NOT NULL,
        team_b TEXT NOT NULL,
        team_b_short TEXT NOT NULL,
        venue TEXT NOT NULL,
        max_overs INTEGER NOT NULL DEFAULT 6,
        status TEXT NOT NULL DEFAULT 'live',
        current_cycle INTEGER NOT NULL DEFAULT 1,
        paused INTEGER NOT NULL DEFAULT 0,
        is_demo INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS balls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        match_id TEXT NOT NULL,
        cycle INTEGER NOT NULL,
        seq INTEGER NOT NULL,
        innings INTEGER NOT NULL CHECK(innings IN (1, 2)),
        over_num INTEGER NOT NULL,
        ball_in_over INTEGER NOT NULL,
        over_ball TEXT NOT NULL,
        batter TEXT NOT NULL,
        non_striker TEXT NOT NULL,
        bowler TEXT NOT NULL,
        runs_bat INTEGER NOT NULL,
        extras INTEGER NOT NULL,
        extra_type TEXT NOT NULL,
        total_runs INTEGER NOT NULL,
        is_legal INTEGER NOT NULL,
        is_wicket INTEGER NOT NULL,
        wicket_type TEXT,
        wicket_player TEXT,
        outcome TEXT NOT NULL,
        commentary TEXT,
        commentary_source TEXT,
        created_at TEXT NOT NULL,
        UNIQUE(match_id, seq),
        FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_balls_match_seq ON balls(match_id, seq);
      CREATE INDEX IF NOT EXISTS idx_balls_match_cycle ON balls(match_id, cycle, seq);

      CREATE TABLE IF NOT EXISTS innings_summaries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        match_id TEXT NOT NULL,
        cycle INTEGER NOT NULL,
        innings INTEGER NOT NULL CHECK(innings IN (1, 2)),
        team TEXT NOT NULL,
        summary TEXT NOT NULL,
        highlights_json TEXT NOT NULL,
        total_runs INTEGER NOT NULL,
        wickets INTEGER NOT NULL,
        overs TEXT NOT NULL,
        run_rate REAL NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE(match_id, cycle, innings),
        FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS predictions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        match_id TEXT NOT NULL,
        cycle INTEGER NOT NULL,
        user_id TEXT NOT NULL,
        innings INTEGER NOT NULL CHECK(innings IN (1, 2)),
        over_num INTEGER NOT NULL,
        bucket TEXT NOT NULL CHECK(bucket IN ('0-5', '6-10', '11+')),
        status TEXT NOT NULL DEFAULT 'pending',
        actual_runs INTEGER,
        actual_bucket TEXT,
        points INTEGER,
        created_at TEXT NOT NULL,
        scored_at TEXT,
        UNIQUE(match_id, cycle, user_id, innings, over_num),
        FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_predictions_lookup ON predictions(match_id, cycle, innings, over_num, status);

      CREATE TABLE IF NOT EXISTS chat_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        match_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        user_name TEXT NOT NULL,
        user_role TEXT NOT NULL,
        text TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_chat_match ON chat_messages(match_id, id DESC);
    `);
  }

  private seedDefaults(): void {
    // Seed admin account if not present
    const existingAdmin = this.getUserByEmail(config.adminEmail);
    if (!existingAdmin) {
      this.createUser({
        email: config.adminEmail,
        password: config.adminPassword,
        name: config.adminName,
        role: 'admin',
      });
    }

    // Seed always-live demo match with id "demo"
    const existingDemo = this.getMatch('demo');
    if (!existingDemo) {
      const now = new Date().toISOString();
      this.db
        .prepare(
          `INSERT INTO matches (
            id, title, short_title, team_a, team_a_short, team_b, team_b_short,
            venue, max_overs, status, current_cycle, paused, is_demo, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'live', 1, 0, 1, ?)`,
        )
        .run(
          'demo',
          'Mumbai Mavericks vs Bengaluru Challengers',
          'MM vs BC',
          'Mumbai Mavericks',
          'MM',
          'Bengaluru Challengers',
          'BC',
          'Wankhede Stadium, Mumbai',
          config.demoOvers,
          now,
        );
    }
  }

  close(): void {
    this.db.close();
  }

  // ---- Users ----
  createUser(input: {
    email: string;
    password: string;
    name: string;
    role?: UserRole;
  }): UserPublic {
    const id = crypto.randomUUID();
    const email = input.email.trim().toLowerCase();
    const name = input.name.trim();
    const role: UserRole = input.role === 'admin' ? 'admin' : 'fan';
    const createdAt = new Date().toISOString();
    const passwordHash = hashPassword(input.password);

    this.db
      .prepare(
        `INSERT INTO users (id, email, password_hash, name, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(id, email, passwordHash, name, role, createdAt);

    return { id, email, name, role, createdAt };
  }

  getUserByEmail(email: string): UserRow | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email.trim().toLowerCase()) as Record<string, unknown> | undefined;
    return row ? mapUserRow(row) : null;
  }

  getUserById(id: string): UserPublic | null {
    const row = this.db
      .prepare(
        'SELECT id, email, name, role, created_at FROM users WHERE id = ?',
      )
      .get(id) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      name: String(row.name),
      role: String(row.role) as UserRole,
      createdAt: String(row.created_at),
    };
  }

  // ---- Matches ----
  listMatches(): MatchRow[] {
    const rows = this.db
      .prepare('SELECT * FROM matches ORDER BY is_demo DESC, created_at DESC')
      .all() as Record<string, unknown>[];
    return rows.map(mapMatchRow);
  }

  getMatch(id: string): MatchRow | null {
    const row = this.db
      .prepare('SELECT * FROM matches WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? mapMatchRow(row) : null;
  }

  setMatchStatus(id: string, status: MatchRow['status']): void {
    this.db
      .prepare('UPDATE matches SET status = ? WHERE id = ?')
      .run(status, id);
  }

  setMatchPaused(id: string, paused: boolean): void {
    this.db
      .prepare('UPDATE matches SET paused = ? WHERE id = ?')
      .run(paused ? 1 : 0, id);
  }

  startNextCycle(id: string): number {
    const match = this.getMatch(id);
    if (!match) throw new Error(`Match not found: ${id}`);
    const nextCycle = match.currentCycle + 1;
    this.db
      .prepare(
        `UPDATE matches SET current_cycle = ?, status = 'live' WHERE id = ?`,
      )
      .run(nextCycle, id);
    return nextCycle;
  }

  // ---- Balls ----
  getLastSeq(matchId: string): number {
    const row = this.db
      .prepare('SELECT COALESCE(MAX(seq), 0) AS max_seq FROM balls WHERE match_id = ?')
      .get(matchId) as { max_seq: number } | undefined;
    return Number(row?.max_seq || 0);
  }

  insertBall(input: {
    matchId: string;
    cycle: number;
    innings: 1 | 2;
    over: number;
    ballInOver: number;
    overBall: string;
    batter: string;
    nonStriker: string;
    bowler: string;
    runsBat: number;
    extras: number;
    extraType: ExtraType;
    totalRuns: number;
    isLegal: boolean;
    isWicket: boolean;
    wicketType: string | null;
    wicketPlayer: string | null;
    outcome: BallOutcome;
    commentary?: string | null;
    commentarySource?: string | null;
  }): BallRecord {
    const seq = this.getLastSeq(input.matchId) + 1;
    const createdAt = new Date().toISOString();
    const res = this.db
      .prepare(
        `INSERT INTO balls (
          match_id, cycle, seq, innings, over_num, ball_in_over, over_ball,
          batter, non_striker, bowler, runs_bat, extras, extra_type, total_runs,
          is_legal, is_wicket, wicket_type, wicket_player, outcome,
          commentary, commentary_source, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.matchId,
        input.cycle,
        seq,
        input.innings,
        input.over,
        input.ballInOver,
        input.overBall,
        input.batter,
        input.nonStriker,
        input.bowler,
        input.runsBat,
        input.extras,
        input.extraType,
        input.totalRuns,
        input.isLegal ? 1 : 0,
        input.isWicket ? 1 : 0,
        input.wicketType,
        input.wicketPlayer,
        input.outcome,
        input.commentary ?? null,
        input.commentarySource ?? null,
        createdAt,
      );

    return {
      id: Number(res.lastInsertRowid),
      matchId: input.matchId,
      cycle: input.cycle,
      seq,
      innings: input.innings,
      over: input.over,
      ballInOver: input.ballInOver,
      overBall: input.overBall,
      batter: input.batter,
      nonStriker: input.nonStriker,
      bowler: input.bowler,
      runsBat: input.runsBat,
      extras: input.extras,
      extraType: input.extraType,
      totalRuns: input.totalRuns,
      isLegal: input.isLegal,
      isWicket: input.isWicket,
      wicketType: input.wicketType,
      wicketPlayer: input.wicketPlayer,
      outcome: input.outcome,
      commentary: input.commentary ?? null,
      commentarySource: input.commentarySource ?? null,
      createdAt,
    };
  }

  updateBallCommentary(
    matchId: string,
    seq: number,
    commentary: string,
    source: string,
  ): void {
    this.db
      .prepare(
        `UPDATE balls SET commentary = ?, commentary_source = ?
         WHERE match_id = ? AND seq = ?`,
      )
      .run(commentary, source, matchId, seq);
  }

  getBallsSince(matchId: string, since: number, limit = 500): BallRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM balls
         WHERE match_id = ? AND seq > ?
         ORDER BY seq ASC
         LIMIT ?`,
      )
      .all(matchId, since, limit) as Record<string, unknown>[];
    return rows.map(mapBallRow);
  }

  getCycleBalls(matchId: string, cycle: number): BallRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM balls
         WHERE match_id = ? AND cycle = ?
         ORDER BY seq ASC`,
      )
      .all(matchId, cycle) as Record<string, unknown>[];
    return rows.map(mapBallRow);
  }

  getBallsForOver(
    matchId: string,
    cycle: number,
    innings: 1 | 2,
    over: number,
  ): BallRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM balls
         WHERE match_id = ? AND cycle = ? AND innings = ? AND over_num = ?
         ORDER BY seq ASC`,
      )
      .all(matchId, cycle, innings, over) as Record<string, unknown>[];
    return rows.map(mapBallRow);
  }

  // ---- Innings summaries ----
  saveInningsSummary(summary: InningsSummaryRecord): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO innings_summaries (
          match_id, cycle, innings, team, summary, highlights_json,
          total_runs, wickets, overs, run_rate, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        summary.matchId,
        summary.cycle,
        summary.innings,
        summary.team,
        summary.summary,
        JSON.stringify(summary.highlights),
        summary.totalRuns,
        summary.wickets,
        summary.overs,
        summary.runRate,
        summary.createdAt,
      );
  }

  getInningsSummaries(
    matchId: string,
    cycle: number,
  ): InningsSummaryRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM innings_summaries
         WHERE match_id = ? AND cycle = ?
         ORDER BY innings ASC`,
      )
      .all(matchId, cycle) as Record<string, unknown>[];
    return rows.map(mapInningsSummaryRow);
  }

  // ---- Predictions ----
  createPrediction(input: {
    matchId: string;
    cycle: number;
    userId: string;
    innings: 1 | 2;
    over: number;
    bucket: Bucket;
  }): PredictionRecord {
    const createdAt = new Date().toISOString();
    const res = this.db
      .prepare(
        `INSERT INTO predictions (
          match_id, cycle, user_id, innings, over_num, bucket, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
      )
      .run(
        input.matchId,
        input.cycle,
        input.userId,
        input.innings,
        input.over,
        input.bucket,
        createdAt,
      );
    return {
      id: Number(res.lastInsertRowid),
      matchId: input.matchId,
      cycle: input.cycle,
      userId: input.userId,
      innings: input.innings,
      over: input.over,
      bucket: input.bucket,
      status: 'pending',
      actualRuns: null,
      actualBucket: null,
      points: null,
      createdAt,
      scoredAt: null,
    };
  }

  getPendingPredictionsForOver(
    matchId: string,
    cycle: number,
    innings: 1 | 2,
    over: number,
  ): PredictionRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM predictions
         WHERE match_id = ? AND cycle = ? AND innings = ? AND over_num = ? AND status = 'pending'`,
      )
      .all(matchId, cycle, innings, over) as Record<string, unknown>[];
    return rows.map(mapPredictionRow);
  }

  scorePrediction(
    id: number,
    actualRuns: number,
    actualBucket: Bucket,
    points: number,
  ): void {
    this.db
      .prepare(
        `UPDATE predictions
         SET status = 'scored', actual_runs = ?, actual_bucket = ?, points = ?, scored_at = ?
         WHERE id = ?`,
      )
      .run(actualRuns, actualBucket, points, new Date().toISOString(), id);
  }

  getUserPredictions(matchId: string, userId: string): PredictionRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM predictions
         WHERE match_id = ? AND user_id = ?
         ORDER BY created_at DESC
         LIMIT 50`,
      )
      .all(matchId, userId) as Record<string, unknown>[];
    return rows.map(mapPredictionRow);
  }

  getLeaderboard(matchId: string, limit = 25): LeaderboardEntry[] {
    const rows = this.db
      .prepare(
        `SELECT
           u.id AS user_id,
           u.name AS name,
           COALESCE(SUM(p.points), 0) AS points,
           SUM(CASE WHEN p.points = 10 THEN 1 ELSE 0 END) AS exact_hits,
           SUM(CASE WHEN p.points = 3 THEN 1 ELSE 0 END) AS close_hits,
           COUNT(p.id) AS total_predictions
         FROM predictions p
         JOIN users u ON u.id = p.user_id
         WHERE p.match_id = ?
         GROUP BY u.id, u.name
         ORDER BY points DESC, exact_hits DESC, close_hits DESC, u.name ASC
         LIMIT ?`,
      )
      .all(matchId, limit) as Record<string, unknown>[];

    return rows.map((row, idx) => ({
      rank: idx + 1,
      userId: String(row.user_id),
      name: String(row.name),
      points: Number(row.points || 0),
      exactHits: Number(row.exact_hits || 0),
      closeHits: Number(row.close_hits || 0),
      totalPredictions: Number(row.total_predictions || 0),
    }));
  }

  // ---- Chat ----
  insertChatMessage(input: {
    matchId: string;
    userId: string;
    userName: string;
    userRole: UserRole;
    text: string;
  }): ChatMessageRecord {
    const createdAt = new Date().toISOString();
    const res = this.db
      .prepare(
        `INSERT INTO chat_messages (match_id, user_id, user_name, user_role, text, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.matchId,
        input.userId,
        input.userName,
        input.userRole,
        input.text,
        createdAt,
      );
    return {
      id: Number(res.lastInsertRowid),
      matchId: input.matchId,
      userId: input.userId,
      userName: input.userName,
      userRole: input.userRole,
      text: input.text,
      createdAt,
    };
  }

  getRecentChat(matchId: string, limit = 50): ChatMessageRecord[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM chat_messages
         WHERE match_id = ?
         ORDER BY id DESC
         LIMIT ?`,
      )
      .all(matchId, limit) as Record<string, unknown>[];
    return rows.reverse().map((row) => ({
      id: Number(row.id),
      matchId: String(row.match_id),
      userId: String(row.user_id),
      userName: String(row.user_name),
      userRole: String(row.user_role) as UserRole,
      text: String(row.text),
      createdAt: String(row.created_at),
    }));
  }
}
