import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth';
import { config } from './config';
import {
  LEAGUES,
  LEAGUE_YEARS,
  buildSeedLeagueStandings,
  getSeedLeagueFixtures,
} from './leagues';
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
  StandingRow,
  TeamRankingRow,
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
    category: (row.category ? String(row.category) : 'kpl') as 'kpl' | 'icc' | 'league',
    leagueCode: row.league_code ? String(row.league_code) : null,
    format: (row.format ? String(row.format) : 'T20') as MatchRow['format'],
    series: row.series ? String(row.series) : null,
    teamAFlag: row.team_a_flag ? String(row.team_a_flag) : null,
    teamBFlag: row.team_b_flag ? String(row.team_b_flag) : null,
    currentCycle: Number(row.current_cycle),
    paused: Number(row.paused) === 1,
    isDemo: Number(row.is_demo) === 1,
    matchNumber: row.match_number == null ? null : Number(row.match_number),
    startTime: row.start_time ? String(row.start_time) : null,
    teamAScore: row.team_a_score ? String(row.team_a_score) : null,
    teamBScore: row.team_b_score ? String(row.team_b_score) : null,
    teamARuns: row.team_a_runs == null ? null : Number(row.team_a_runs),
    teamABalls: row.team_a_balls == null ? null : Number(row.team_a_balls),
    teamBRuns: row.team_b_runs == null ? null : Number(row.team_b_runs),
    teamBBalls: row.team_b_balls == null ? null : Number(row.team_b_balls),
    winnerShort: row.winner_short ? String(row.winner_short) : null,
    resultText: row.result_text ? String(row.result_text) : null,
    playerOfMatch: row.player_of_match ? String(row.player_of_match) : null,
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

      CREATE TABLE IF NOT EXISTS league_standings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        league_code TEXT NOT NULL,
        gender TEXT NOT NULL CHECK(gender IN ('men', 'women')),
        season INTEGER NOT NULL,
        team TEXT NOT NULL,
        short TEXT NOT NULL,
        played INTEGER NOT NULL,
        won INTEGER NOT NULL,
        lost INTEGER NOT NULL,
        tied INTEGER NOT NULL DEFAULT 0,
        points INTEGER NOT NULL,
        net_run_rate REAL NOT NULL,
        form_json TEXT NOT NULL,
        champion INTEGER NOT NULL DEFAULT 0,
        UNIQUE(league_code, season, short)
      );

      CREATE INDEX IF NOT EXISTS idx_league_standings_lookup ON league_standings(league_code, season);
    `);

    // Safe additive migrations for existing SQLite files
    const matchCols = this.db
      .prepare('PRAGMA table_info(matches)')
      .all() as Array<{ name: string }>;
    const existingCols = new Set(matchCols.map((c) => c.name));
    const additions: Array<[string, string]> = [
      ['match_number', 'INTEGER'],
      ['start_time', 'TEXT'],
      ['team_a_score', 'TEXT'],
      ['team_b_score', 'TEXT'],
      ['team_a_runs', 'INTEGER'],
      ['team_a_balls', 'INTEGER'],
      ['team_b_runs', 'INTEGER'],
      ['team_b_balls', 'INTEGER'],
      ['winner_short', 'TEXT'],
      ['result_text', 'TEXT'],
      ['player_of_match', 'TEXT'],
      ['category', 'TEXT'],
      ['format', 'TEXT'],
      ['series', 'TEXT'],
      ['team_a_flag', 'TEXT'],
      ['team_b_flag', 'TEXT'],
      ['league_code', 'TEXT'],
    ];
    for (const [col, type] of additions) {
      if (!existingCols.has(col)) {
        this.db.exec(`ALTER TABLE matches ADD COLUMN ${col} ${type};`);
      }
    }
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

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    // Seed always-live demo match with id "demo"
    const existingDemo = this.getMatch('demo');
    if (!existingDemo) {
      this.db
        .prepare(
          `INSERT INTO matches (
            id, title, short_title, team_a, team_a_short, team_b, team_b_short,
            venue, max_overs, status, current_cycle, paused, is_demo,
            match_number, start_time, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'live', 1, 0, 1, ?, ?, ?)`,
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
          5,
          nowIso,
          nowIso,
        );
    } else if (existingDemo.matchNumber == null) {
      this.db
        .prepare('UPDATE matches SET match_number = 5, start_time = ? WHERE id = ?')
        .run(nowIso, 'demo');
    }

    // Seed 3 additional concurrent LIVE matches (total 4 live matches!)
    const extraLiveMatches: Array<{
      id: string;
      matchNumber: number;
      title: string;
      shortTitle: string;
      teamA: string;
      teamAShort: string;
      teamB: string;
      teamBShort: string;
      venue: string;
      category: 'icc' | 'league';
      leagueCode: string | null;
      format: 'T20' | 'T20I';
      series: string;
      teamAFlag: string | null;
      teamBFlag: string | null;
    }> = [
      {
        id: 'live-ind-aus',
        matchNumber: 1,
        title: 'India vs Australia',
        shortTitle: 'IND vs AUS',
        teamA: 'India',
        teamAShort: 'IND',
        teamB: 'Australia',
        teamBShort: 'AUS',
        venue: 'Narendra Modi Stadium, Ahmedabad',
        category: 'icc',
        leagueCode: null,
        format: 'T20I',
        series: 'ICC T20I Series • Match 1',
        teamAFlag: 'IND',
        teamBFlag: 'AUS',
      },
      {
        id: 'live-mi-csk',
        matchNumber: 2,
        title: 'Mumbai Indians vs Chennai Super Kings',
        shortTitle: 'MI vs CSK',
        teamA: 'Mumbai Indians',
        teamAShort: 'MI',
        teamB: 'Chennai Super Kings',
        teamBShort: 'CSK',
        venue: 'Wankhede Stadium, Mumbai',
        category: 'league',
        leagueCode: 'IPL',
        format: 'T20',
        series: 'IPL 2026 • El Clasico',
        teamAFlag: null,
        teamBFlag: null,
      },
      {
        id: 'live-wpl',
        matchNumber: 3,
        title: 'Royal Challengers Bengaluru W vs Mumbai Indians W',
        shortTitle: 'RCBW vs MIW',
        teamA: 'Royal Challengers Bengaluru W',
        teamAShort: 'RCBW',
        teamB: 'Mumbai Indians W',
        teamBShort: 'MIW',
        venue: 'M. Chinnaswamy Stadium, Bengaluru',
        category: 'league',
        leagueCode: 'WPL',
        format: 'T20',
        series: 'WPL 2026 • Live',
        teamAFlag: null,
        teamBFlag: null,
      },
    ];

    const insertLive = this.db.prepare(
      `INSERT OR IGNORE INTO matches (
        id, title, short_title, team_a, team_a_short, team_b, team_b_short,
        venue, max_overs, status, category, league_code, format, series,
        team_a_flag, team_b_flag, current_cycle, paused, is_demo,
        match_number, start_time, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'live', ?, ?, ?, ?, ?, ?, 1, 0, 1, ?, ?, ?)`,
    );
    for (const lm of extraLiveMatches) {
      insertLive.run(
        lm.id,
        lm.title,
        lm.shortTitle,
        lm.teamA,
        lm.teamAShort,
        lm.teamB,
        lm.teamBShort,
        lm.venue,
        config.demoOvers,
        lm.category,
        lm.leagueCode,
        lm.format,
        lm.series,
        lm.teamAFlag,
        lm.teamBFlag,
        lm.matchNumber,
        nowIso,
        nowIso,
      );
    }

    // Seed tournament completed & upcoming matches (idempotent)
    const fixtures: Array<{
      id: string;
      matchNumber: number;
      title: string;
      shortTitle: string;
      teamA: string;
      teamAShort: string;
      teamB: string;
      teamBShort: string;
      venue: string;
      maxOvers: number;
      status: 'completed' | 'upcoming';
      startTime: string;
      teamAScore?: string;
      teamBScore?: string;
      teamARuns?: number;
      teamABalls?: number;
      teamBRuns?: number;
      teamBBalls?: number;
      winnerShort?: string;
      resultText?: string;
      playerOfMatch?: string;
    }> = [
      {
        id: 'kpl-1',
        matchNumber: 1,
        title: 'Chennai Kings vs Kolkata Knights',
        shortTitle: 'CK vs KK',
        teamA: 'Chennai Kings',
        teamAShort: 'CK',
        teamB: 'Kolkata Knights',
        teamBShort: 'KK',
        venue: 'M. A. Chidambaram Stadium, Chennai',
        maxOvers: 20,
        status: 'completed',
        startTime: new Date(nowMs - 4 * 86_400_000).toISOString(),
        teamAScore: '194/5 (20.0)',
        teamBScore: '176/8 (20.0)',
        teamARuns: 194,
        teamABalls: 120,
        teamBRuns: 176,
        teamBBalls: 120,
        winnerShort: 'CK',
        resultText: 'Chennai Kings won by 18 runs',
        playerOfMatch: 'R. Gaikwad (72 off 44)',
      },
      {
        id: 'kpl-2',
        matchNumber: 2,
        title: 'Delhi Capitals vs Hyderabad Sunrisers',
        shortTitle: 'DC vs HS',
        teamA: 'Delhi Capitals',
        teamAShort: 'DC',
        teamB: 'Hyderabad Sunrisers',
        teamBShort: 'HS',
        venue: 'Arun Jaitley Stadium, Delhi',
        maxOvers: 20,
        status: 'completed',
        startTime: new Date(nowMs - 3 * 86_400_000).toISOString(),
        teamAScore: '168/7 (20.0)',
        teamBScore: '171/5 (18.4)',
        teamARuns: 168,
        teamABalls: 120,
        teamBRuns: 171,
        teamBBalls: 112,
        winnerShort: 'HS',
        resultText: 'Hyderabad Sunrisers won by 5 wickets',
        playerOfMatch: 'H. Klaasen (61* off 31)',
      },
      {
        id: 'kpl-3',
        matchNumber: 3,
        title: 'Bengaluru Challengers vs Chennai Kings',
        shortTitle: 'BC vs CK',
        teamA: 'Bengaluru Challengers',
        teamAShort: 'BC',
        teamB: 'Chennai Kings',
        teamBShort: 'CK',
        venue: 'M. Chinnaswamy Stadium, Bengaluru',
        maxOvers: 20,
        status: 'completed',
        startTime: new Date(nowMs - 2 * 86_400_000).toISOString(),
        teamAScore: '205/4 (20.0)',
        teamBScore: '199/6 (20.0)',
        teamARuns: 205,
        teamABalls: 120,
        teamBRuns: 199,
        teamBBalls: 120,
        winnerShort: 'BC',
        resultText: 'Bengaluru Challengers won by 6 runs',
        playerOfMatch: 'V. Kohli (84* off 50)',
      },
      {
        id: 'kpl-4',
        matchNumber: 4,
        title: 'Hyderabad Sunrisers vs Mumbai Mavericks',
        shortTitle: 'HS vs MM',
        teamA: 'Hyderabad Sunrisers',
        teamAShort: 'HS',
        teamB: 'Mumbai Mavericks',
        teamBShort: 'MM',
        venue: 'Rajiv Gandhi Intl Stadium, Hyderabad',
        maxOvers: 20,
        status: 'completed',
        startTime: new Date(nowMs - 1 * 86_400_000).toISOString(),
        teamAScore: '182/6 (20.0)',
        teamBScore: '185/6 (19.1)',
        teamARuns: 182,
        teamABalls: 120,
        teamBRuns: 185,
        teamBBalls: 115,
        winnerShort: 'MM',
        resultText: 'Mumbai Mavericks won by 4 wickets',
        playerOfMatch: 'S. Yadav (68 off 36)',
      },
      {
        id: 'kpl-5',
        matchNumber: 6,
        title: 'Kolkata Knights vs Delhi Capitals',
        shortTitle: 'KK vs DC',
        teamA: 'Kolkata Knights',
        teamAShort: 'KK',
        teamB: 'Delhi Capitals',
        teamBShort: 'DC',
        venue: 'Eden Gardens, Kolkata',
        maxOvers: 20,
        status: 'upcoming',
        startTime: new Date(nowMs + 3 * 3_600_000).toISOString(),
      },
      {
        id: 'kpl-6',
        matchNumber: 7,
        title: 'Chennai Kings vs Mumbai Mavericks',
        shortTitle: 'CK vs MM',
        teamA: 'Chennai Kings',
        teamAShort: 'CK',
        teamB: 'Mumbai Mavericks',
        teamBShort: 'MM',
        venue: 'M. A. Chidambaram Stadium, Chennai',
        maxOvers: 20,
        status: 'upcoming',
        startTime: new Date(nowMs + 1 * 86_400_000).toISOString(),
      },
      {
        id: 'kpl-7',
        matchNumber: 8,
        title: 'Bengaluru Challengers vs Hyderabad Sunrisers',
        shortTitle: 'BC vs HS',
        teamA: 'Bengaluru Challengers',
        teamAShort: 'BC',
        teamB: 'Hyderabad Sunrisers',
        teamBShort: 'HS',
        venue: 'M. Chinnaswamy Stadium, Bengaluru',
        maxOvers: 20,
        status: 'upcoming',
        startTime: new Date(nowMs + 2 * 86_400_000).toISOString(),
      },
      {
        id: 'kpl-8',
        matchNumber: 9,
        title: 'Kolkata Knights vs Mumbai Mavericks',
        shortTitle: 'KK vs MM',
        teamA: 'Kolkata Knights',
        teamAShort: 'KK',
        teamB: 'Mumbai Mavericks',
        teamBShort: 'MM',
        venue: 'Eden Gardens, Kolkata',
        maxOvers: 20,
        status: 'upcoming',
        startTime: new Date(nowMs + 3 * 86_400_000).toISOString(),
      },
    ];

    const insertFixture = this.db.prepare(
      `INSERT OR IGNORE INTO matches (
        id, title, short_title, team_a, team_a_short, team_b, team_b_short,
        venue, max_overs, status, category, format, series, team_a_flag, team_b_flag,
        current_cycle, paused, is_demo,
        match_number, start_time, team_a_score, team_b_score,
        team_a_runs, team_a_balls, team_b_runs, team_b_balls,
        winner_short, result_text, player_of_match, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'kpl', 'T20', 'Krikbuzz Premier League 2026', NULL, NULL, 1, 1, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    for (const f of fixtures) {
      insertFixture.run(
        f.id,
        f.title,
        f.shortTitle,
        f.teamA,
        f.teamAShort,
        f.teamB,
        f.teamBShort,
        f.venue,
        f.maxOvers,
        f.status,
        f.matchNumber,
        f.startTime,
        f.teamAScore ?? null,
        f.teamBScore ?? null,
        f.teamARuns ?? null,
        f.teamABalls ?? null,
        f.teamBRuns ?? null,
        f.teamBBalls ?? null,
        f.winnerShort ?? null,
        f.resultText ?? null,
        f.playerOfMatch ?? null,
        nowIso,
      );
    }

    // Backfill KPL metadata on existing rows if missing
    this.db.exec(
      `UPDATE matches
       SET category = COALESCE(category, 'kpl'),
           format = COALESCE(format, 'T20'),
           series = COALESCE(series, 'Krikbuzz Premier League 2026')
       WHERE id = 'demo' OR id LIKE 'kpl-%';`,
    );

    // Seed ICC International matches with country flag codes (idempotent)
    const iccFixtures: Array<{
      id: string;
      matchNumber: number;
      title: string;
      shortTitle: string;
      teamA: string;
      teamAShort: string;
      teamAFlag: string;
      teamB: string;
      teamBShort: string;
      teamBFlag: string;
      venue: string;
      maxOvers: number;
      format: 'T20I' | 'ODI' | 'TEST';
      series: string;
      status: 'completed' | 'upcoming';
      startTime: string;
      teamAScore?: string;
      teamBScore?: string;
      teamARuns?: number;
      teamABalls?: number;
      teamBRuns?: number;
      teamBBalls?: number;
      winnerShort?: string;
      resultText?: string;
      playerOfMatch?: string;
    }> = [
      {
        id: 'icc-1',
        matchNumber: 1,
        title: 'India vs Pakistan',
        shortTitle: 'IND vs PAK',
        teamA: 'India',
        teamAShort: 'IND',
        teamAFlag: 'IND',
        teamB: 'Pakistan',
        teamBShort: 'PAK',
        teamBFlag: 'PAK',
        venue: 'Melbourne Cricket Ground, Australia',
        maxOvers: 20,
        format: 'T20I',
        series: 'ICC International Series 2026',
        status: 'completed',
        startTime: new Date(nowMs - 5 * 86_400_000).toISOString(),
        teamAScore: '172/4 (18.5)',
        teamBScore: '169/8 (20.0)',
        teamARuns: 172,
        teamABalls: 113,
        teamBRuns: 169,
        teamBBalls: 120,
        winnerShort: 'IND',
        resultText: 'India won by 6 wickets',
        playerOfMatch: 'J. Bumrah (3/18)',
      },
      {
        id: 'icc-2',
        matchNumber: 2,
        title: 'Australia vs New Zealand',
        shortTitle: 'AUS vs NZ',
        teamA: 'Australia',
        teamAShort: 'AUS',
        teamAFlag: 'AUS',
        teamB: 'New Zealand',
        teamBShort: 'NZ',
        teamBFlag: 'NZ',
        venue: 'Sydney Cricket Ground, Australia',
        maxOvers: 50,
        format: 'ODI',
        series: 'ICC Champions Trophy Series',
        status: 'completed',
        startTime: new Date(nowMs - 4 * 86_400_000).toISOString(),
        teamAScore: '286/6 (47.3)',
        teamBScore: '283/9 (50.0)',
        teamARuns: 286,
        teamABalls: 285,
        teamBRuns: 283,
        teamBBalls: 300,
        winnerShort: 'AUS',
        resultText: 'Australia won by 4 wickets',
        playerOfMatch: 'T. Head (92 off 79)',
      },
      {
        id: 'icc-3',
        matchNumber: 3,
        title: 'India vs England',
        shortTitle: 'IND vs ENG',
        teamA: 'India',
        teamAShort: 'IND',
        teamAFlag: 'IND',
        teamB: 'England',
        teamBShort: 'ENG',
        teamBFlag: 'ENG',
        venue: 'Wankhede Stadium, Mumbai',
        maxOvers: 20,
        format: 'T20I',
        series: 'ICC International Series 2026',
        status: 'completed',
        startTime: new Date(nowMs - 2 * 86_400_000).toISOString(),
        teamAScore: '198/5 (20.0)',
        teamBScore: '174/9 (20.0)',
        teamARuns: 198,
        teamABalls: 120,
        teamBRuns: 174,
        teamBBalls: 120,
        winnerShort: 'IND',
        resultText: 'India won by 24 runs',
        playerOfMatch: 'V. Kohli (78* off 46)',
      },
      {
        id: 'icc-4',
        matchNumber: 4,
        title: 'South Africa vs Pakistan',
        shortTitle: 'SA vs PAK',
        teamA: 'South Africa',
        teamAShort: 'SA',
        teamAFlag: 'SA',
        teamB: 'Pakistan',
        teamBShort: 'PAK',
        teamBFlag: 'PAK',
        venue: 'Newlands, Cape Town',
        maxOvers: 20,
        format: 'T20I',
        series: 'ICC International Series 2026',
        status: 'completed',
        startTime: new Date(nowMs - 1 * 86_400_000).toISOString(),
        teamAScore: '184/6 (20.0)',
        teamBScore: '169/7 (20.0)',
        teamARuns: 184,
        teamABalls: 120,
        teamBRuns: 169,
        teamBBalls: 120,
        winnerShort: 'SA',
        resultText: 'South Africa won by 15 runs',
        playerOfMatch: 'K. Rabada (3/22)',
      },
      {
        id: 'icc-5',
        matchNumber: 5,
        title: 'India vs Australia',
        shortTitle: 'IND vs AUS',
        teamA: 'India',
        teamAShort: 'IND',
        teamAFlag: 'IND',
        teamB: 'Australia',
        teamBShort: 'AUS',
        teamBFlag: 'AUS',
        venue: 'Narendra Modi Stadium, Ahmedabad',
        maxOvers: 20,
        format: 'T20I',
        series: 'ICC International Series 2026',
        status: 'upcoming',
        startTime: new Date(nowMs + 5 * 3_600_000).toISOString(),
      },
      {
        id: 'icc-6',
        matchNumber: 6,
        title: 'England vs Pakistan',
        shortTitle: 'ENG vs PAK',
        teamA: 'England',
        teamAShort: 'ENG',
        teamAFlag: 'ENG',
        teamB: 'Pakistan',
        teamBShort: 'PAK',
        teamBFlag: 'PAK',
        venue: "Lord's Cricket Ground, London",
        maxOvers: 50,
        format: 'ODI',
        series: 'ICC Champions Trophy Series',
        status: 'upcoming',
        startTime: new Date(nowMs + 1 * 86_400_000 + 2 * 3_600_000).toISOString(),
      },
      {
        id: 'icc-7',
        matchNumber: 7,
        title: 'South Africa vs New Zealand',
        shortTitle: 'SA vs NZ',
        teamA: 'South Africa',
        teamAShort: 'SA',
        teamAFlag: 'SA',
        teamB: 'New Zealand',
        teamBShort: 'NZ',
        teamBFlag: 'NZ',
        venue: 'Wanderers Stadium, Johannesburg',
        maxOvers: 90,
        format: 'TEST',
        series: 'ICC World Test Championship',
        status: 'upcoming',
        startTime: new Date(nowMs + 2 * 86_400_000 + 4 * 3_600_000).toISOString(),
      },
      {
        id: 'icc-8',
        matchNumber: 8,
        title: 'Sri Lanka vs West Indies',
        shortTitle: 'SL vs WI',
        teamA: 'Sri Lanka',
        teamAShort: 'SL',
        teamAFlag: 'SL',
        teamB: 'West Indies',
        teamBShort: 'WI',
        teamBFlag: 'WI',
        venue: 'R. Premadasa Stadium, Colombo',
        maxOvers: 20,
        format: 'T20I',
        series: 'ICC International Series 2026',
        status: 'upcoming',
        startTime: new Date(nowMs + 3 * 86_400_000 + 3 * 3_600_000).toISOString(),
      },
    ];

    const insertIccFixture = this.db.prepare(
      `INSERT OR IGNORE INTO matches (
        id, title, short_title, team_a, team_a_short, team_b, team_b_short,
        venue, max_overs, status, category, format, series, team_a_flag, team_b_flag,
        current_cycle, paused, is_demo,
        match_number, start_time, team_a_score, team_b_score,
        team_a_runs, team_a_balls, team_b_runs, team_b_balls,
        winner_short, result_text, player_of_match, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'icc', ?, ?, ?, ?, 1, 1, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    for (const f of iccFixtures) {
      insertIccFixture.run(
        f.id,
        f.title,
        f.shortTitle,
        f.teamA,
        f.teamAShort,
        f.teamB,
        f.teamBShort,
        f.venue,
        f.maxOvers,
        f.status,
        f.format,
        f.series,
        f.teamAFlag,
        f.teamBFlag,
        f.matchNumber,
        f.startTime,
        f.teamAScore ?? null,
        f.teamBScore ?? null,
        f.teamARuns ?? null,
        f.teamABalls ?? null,
        f.teamBRuns ?? null,
        f.teamBBalls ?? null,
        f.winnerShort ?? null,
        f.resultText ?? null,
        f.playerOfMatch ?? null,
        nowIso,
      );
    }

    // Seed global T20 league fixtures (IPL, WPL, SA20, SA20W, BBL, WBBL, MLC, WMLC)
    const leagueFixtures = getSeedLeagueFixtures(nowMs);
    const insertLeagueFixture = this.db.prepare(
      `INSERT OR IGNORE INTO matches (
        id, title, short_title, team_a, team_a_short, team_b, team_b_short,
        venue, max_overs, status, category, league_code, format, series,
        team_a_flag, team_b_flag, current_cycle, paused, is_demo,
        match_number, start_time, team_a_score, team_b_score,
        team_a_runs, team_a_balls, team_b_runs, team_b_balls,
        winner_short, result_text, player_of_match, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'league', ?, 'T20', ?, NULL, NULL, 1, 1, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const f of leagueFixtures) {
      insertLeagueFixture.run(
        f.id,
        f.title,
        f.shortTitle,
        f.teamA,
        f.teamAShort,
        f.teamB,
        f.teamBShort,
        f.venue,
        f.maxOvers,
        f.status,
        f.leagueCode,
        f.series,
        f.matchNumber,
        f.startTime,
        f.teamAScore ?? null,
        f.teamBScore ?? null,
        f.teamARuns ?? null,
        f.teamABalls ?? null,
        f.teamBRuns ?? null,
        f.teamBBalls ?? null,
        f.winnerShort ?? null,
        f.resultText ?? null,
        f.playerOfMatch ?? null,
        nowIso,
      );
    }

    // Seed / upgrade year-wise league standings (2023-2027, 10 IPL teams) idempotently
    const iplCheck = this.db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM league_standings WHERE league_code = 'IPL' AND season IN (2023, 2024, 2025, 2026, 2027)",
      )
      .get() as { cnt: number } | undefined;
    if (!iplCheck || Number(iplCheck.cnt) < 50) {
      this.db.exec('DELETE FROM league_standings;');
    }

    const insertStanding = this.db.prepare(
      `INSERT OR IGNORE INTO league_standings (
        league_code, gender, season, team, short,
        played, won, lost, tied, points, net_run_rate, form_json, champion
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const row of buildSeedLeagueStandings()) {
      insertStanding.run(
        row.leagueCode,
        row.gender,
        row.season,
        row.team,
        row.short,
        row.played,
        row.won,
        row.lost,
        row.tied,
        row.points,
        row.netRunRate,
        JSON.stringify(row.form),
        row.champion ? 1 : 0,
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
      .prepare(
        `SELECT * FROM matches
         ORDER BY CASE WHEN id = 'demo' THEN 0 WHEN is_demo = 1 THEN 1 WHEN status = 'live' OR status = 'innings_break' THEN 2 WHEN status = 'upcoming' THEN 3 ELSE 4 END,
                  COALESCE(match_number, 999) ASC`,
      )
      .all() as Record<string, unknown>[];
    return rows.map(mapMatchRow);
  }

  getTournamentStandings(category: 'kpl' | 'icc' = 'kpl'): {
    standings: StandingRow[];
    rankings: TeamRankingRow[];
  } {
    const allMatches = this.listMatches().filter(
      (m) => (m.category ?? 'kpl') === category,
    );
    const teamMap = new Map<
      string,
      {
        team: string;
        short: string;
        flag: string | null;
        played: number;
        won: number;
        lost: number;
        tied: number;
        points: number;
        runsFor: number;
        ballsFaced: number;
        runsAgainst: number;
        ballsBowled: number;
        form: Array<'W' | 'L' | 'T'>;
      }
    >();

    const ensureTeam = (name: string, short: string, flag?: string | null) => {
      let entry = teamMap.get(short);
      if (!entry) {
        entry = {
          team: name,
          short,
          flag: flag ?? null,
          played: 0,
          won: 0,
          lost: 0,
          tied: 0,
          points: 0,
          runsFor: 0,
          ballsFaced: 0,
          runsAgainst: 0,
          ballsBowled: 0,
          form: [],
        };
        teamMap.set(short, entry);
      } else if (flag && !entry.flag) {
        entry.flag = flag;
      }
      return entry;
    };

    // Ensure every team in the category appears in standings even before playing
    for (const m of allMatches) {
      ensureTeam(m.teamA, m.teamAShort, m.teamAFlag);
      ensureTeam(m.teamB, m.teamBShort, m.teamBFlag);
    }

    // Aggregate completed tournament matches (excluding looping demo)
    const completed = allMatches
      .filter((m) => !m.isDemo && m.status === 'completed')
      .sort((a, b) => (a.matchNumber ?? 0) - (b.matchNumber ?? 0));

    for (const m of completed) {
      const a = ensureTeam(m.teamA, m.teamAShort, m.teamAFlag);
      const b = ensureTeam(m.teamB, m.teamBShort, m.teamBFlag);
      a.played += 1;
      b.played += 1;

      const aRuns = m.teamARuns ?? 0;
      const aBalls = m.teamABalls ?? m.maxOvers * 6;
      const bRuns = m.teamBRuns ?? 0;
      const bBalls = m.teamBBalls ?? m.maxOvers * 6;

      a.runsFor += aRuns;
      a.ballsFaced += aBalls;
      a.runsAgainst += bRuns;
      a.ballsBowled += bBalls;

      b.runsFor += bRuns;
      b.ballsFaced += bBalls;
      b.runsAgainst += aRuns;
      b.ballsBowled += aBalls;

      if (m.winnerShort === m.teamAShort) {
        a.won += 1;
        a.points += 2;
        a.form.push('W');
        b.lost += 1;
        b.form.push('L');
      } else if (m.winnerShort === m.teamBShort) {
        b.won += 1;
        b.points += 2;
        b.form.push('W');
        a.lost += 1;
        a.form.push('L');
      } else {
        a.tied += 1;
        b.tied += 1;
        a.points += 1;
        b.points += 1;
        a.form.push('T');
        b.form.push('T');
      }
    }

    const withNrr = Array.from(teamMap.values()).map((t) => {
      const forRate = t.ballsFaced > 0 ? (t.runsFor * 6) / t.ballsFaced : 0;
      const againstRate =
        t.ballsBowled > 0 ? (t.runsAgainst * 6) / t.ballsBowled : 0;
      const netRunRate = Number((forRate - againstRate).toFixed(3));
      return {
        ...t,
        netRunRate,
        form: t.form.slice(-5),
      };
    });

    const sortedStandings = [...withNrr].sort(
      (a, b) =>
        b.points - a.points ||
        b.netRunRate - a.netRunRate ||
        b.won - a.won ||
        a.team.localeCompare(b.team),
    );

    const standings: StandingRow[] = sortedStandings.map((t, i) => ({
      rank: i + 1,
      ...t,
      qualified: i < 4,
    }));

    // Power / Team Rankings: combines win%, NRR, points, and average score
    const rankings: TeamRankingRow[] = withNrr
      .map((t) => {
        const winPct =
          t.played > 0 ? Math.round((t.won / t.played) * 100) : 0;
        const avgScore =
          t.played > 0 ? Number((t.runsFor / t.played).toFixed(1)) : 0;
        const rating = Math.round(
          Math.max(
            60,
            Math.min(
              150,
              100 + t.points * 8 + t.netRunRate * 12 + (t.played > 0 ? (winPct - 50) * 0.2 : 0),
            ),
          ),
        );
        return {
          rank: 0,
          team: t.team,
          short: t.short,
          flag: t.flag,
          rating,
          winPct,
          points: t.points,
          netRunRate: t.netRunRate,
          played: t.played,
          won: t.won,
          avgScore,
          form: t.form,
        };
      })
      .sort(
        (a, b) =>
          b.rating - a.rating ||
          b.points - a.points ||
          b.netRunRate - a.netRunRate,
      )
      .map((t, i) => ({ ...t, rank: i + 1 }));

    return { standings, rankings };
  }

  getLeagueStandings(
    leagueCode: string,
    season: number,
  ): {
    standings: StandingRow[];
    champion: string | null;
    matches: MatchRow[];
  } {
    const code = leagueCode.toUpperCase();
    const rows = this.db
      .prepare(
        `SELECT * FROM league_standings
         WHERE league_code = ? AND season = ?
         ORDER BY points DESC, net_run_rate DESC, won DESC, team ASC`,
      )
      .all(code, season) as Record<string, unknown>[];

    let champion: string | null = null;
    const standings: StandingRow[] = rows.map((row, idx) => {
      const isChamp = Number(row.champion) === 1;
      if (isChamp) champion = String(row.team);
      let form: Array<'W' | 'L' | 'T'> = [];
      try {
        form = JSON.parse(String(row.form_json || '[]'));
      } catch {
        form = [];
      }
      return {
        rank: idx + 1,
        team: String(row.team),
        short: String(row.short),
        flag: null,
        played: Number(row.played),
        won: Number(row.won),
        lost: Number(row.lost),
        tied: Number(row.tied),
        points: Number(row.points),
        runsFor: 0,
        ballsFaced: 0,
        runsAgainst: 0,
        ballsBowled: 0,
        netRunRate: Number(row.net_run_rate),
        form,
        qualified: idx < 4,
        champion: isChamp,
      };
    });

    const matchRows = this.db
      .prepare(
        `SELECT * FROM matches
         WHERE league_code = ?
         ORDER BY CASE status WHEN 'live' THEN 0 WHEN 'upcoming' THEN 1 ELSE 2 END,
                  COALESCE(match_number, 999) ASC`,
      )
      .all(code) as Record<string, unknown>[];

    return {
      standings,
      champion,
      matches: matchRows.map(mapMatchRow),
    };
  }

  getLeaguesCatalog() {
    return {
      leagues: LEAGUES,
      years: LEAGUE_YEARS,
    };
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
