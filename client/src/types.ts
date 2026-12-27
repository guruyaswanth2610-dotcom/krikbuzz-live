export type UserRole = 'fan' | 'admin';
export type Bucket = '0-5' | '6-10' | '11+';
export type BallOutcome = '0' | '1' | '2' | '3' | '4' | '6' | 'W' | 'Wd' | 'Nb';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt?: string;
}

export interface BattingRow {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissal: string;
  onStrike: boolean;
  battingOrder: number;
}

export interface BowlingRow {
  name: string;
  legalBalls: number;
  overs: string;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  overBall: string;
  batter: string;
  bowler: string;
  wicketType: string;
}

export interface OverSummary {
  innings: 1 | 2;
  over: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  balls: string[];
  complete: boolean;
  bucket: Bucket;
}

export interface InningsScorecard {
  innings: 1 | 2;
  battingTeam: string;
  battingTeamShort: string;
  bowlingTeam: string;
  bowlingTeamShort: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  extras: number;
  fours: number;
  sixes: number;
  dotBalls?: number;
  completed: boolean;
  batting: BattingRow[];
  bowling: BowlingRow[];
  fallOfWickets: FallOfWicket[];
  overSummaries: OverSummary[];
}

export interface InningsSummary {
  matchId: string;
  cycle: number;
  innings: 1 | 2;
  team: string;
  summary: string;
  highlights: string[];
  totalRuns: number;
  wickets: number;
  overs: string;
  runRate: number;
  createdAt: string;
}

export interface Scorecard {
  matchId: string;
  cycle: number;
  status: 'live' | 'innings_break' | 'completed';
  maxOvers: number;
  currentInnings: 1 | 2;
  currentOver: number;
  currentOverLegalBalls: number;
  nextOpenOver: { innings: 1 | 2; over: number } | null;
  battingTeam: string;
  battingTeamShort: string;
  bowlingTeam: string;
  bowlingTeamShort: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  target: number | null;
  runsNeeded: number | null;
  ballsRemaining: number | null;
  requiredRunRate: number | null;
  resultText: string | null;
  striker: string;
  nonStriker: string;
  currentBowler: string;
  currentOverBalls: string[];
  lastSeq: number;
  innings: InningsScorecard[];
  inningsSummaries: InningsSummary[];
}

export interface MatchInfo {
  id: string;
  title: string;
  shortTitle: string;
  teamA: string;
  teamAShort: string;
  teamB: string;
  teamBShort: string;
  venue: string;
  maxOvers: number;
  status: 'live' | 'innings_break' | 'upcoming' | 'completed';
  category?: 'kpl' | 'icc' | 'league';
  leagueCode?: string | null;
  format?: 'T20' | 'T20I' | 'ODI' | 'TEST';
  series?: string | null;
  teamAFlag?: string | null;
  teamBFlag?: string | null;
  currentCycle: number;
  paused: boolean;
  isDemo: boolean;
  matchNumber?: number | null;
  startTime?: string | null;
  teamAScore?: string | null;
  teamBScore?: string | null;
  winnerShort?: string | null;
  resultText?: string | null;
  playerOfMatch?: string | null;
  scorecard?: Scorecard | null;
  lastSeq?: number;
}

export interface StandingRow {
  rank: number;
  team: string;
  short: string;
  flag?: string | null;
  played: number;
  won: number;
  lost: number;
  tied: number;
  points: number;
  runsFor: number;
  ballsFaced: number;
  runsAgainst: number;
  ballsBowled: number;
  netRunRate: number;
  form: Array<'W' | 'L' | 'T'>;
  qualified: boolean;
  champion?: boolean;
}

export interface LeagueInfo {
  code: string;
  name: string;
  shortName: string;
  gender: 'men' | 'women';
  country: string;
  format: 'T20';
  accent: string;
  seasons: number[];
}

export interface TeamRankingRow {
  rank: number;
  team: string;
  short: string;
  flag?: string | null;
  rating: number;
  winPct: number;
  points: number;
  netRunRate: number;
  played: number;
  won: number;
  avgScore: number;
  form: Array<'W' | 'L' | 'T'>;
}

export interface BallRecord {
  id: number;
  matchId: string;
  cycle: number;
  seq: number;
  innings: 1 | 2;
  over: number;
  ballInOver: number;
  overBall: string;
  batter: string;
  nonStriker: string;
  bowler: string;
  runsBat: number;
  extras: number;
  extraType: 'none' | 'wide' | 'noball';
  totalRuns: number;
  isLegal: boolean;
  isWicket: boolean;
  wicketType: string | null;
  wicketPlayer: string | null;
  outcome: BallOutcome;
  commentary: string | null;
  commentarySource: string | null;
  createdAt: string;
  replayed?: boolean;
}

export interface Prediction {
  id: number;
  matchId: string;
  cycle: number;
  userId: string;
  innings: 1 | 2;
  over: number;
  bucket: Bucket;
  status: 'pending' | 'scored';
  actualRuns: number | null;
  actualBucket: Bucket | null;
  points: number | null;
  createdAt: string;
  scoredAt: string | null;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  points: number;
  exactHits: number;
  closeHits: number;
  totalPredictions: number;
}

export interface ChatMessage {
  id: number;
  matchId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  text: string;
  createdAt: string;
}

export interface AskMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  grounded?: boolean;
  refused?: boolean;
  provider?: string;
}
