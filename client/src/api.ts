import type {
  BallOutcome,
  BallRecord,
  Bucket,
  ChatMessage,
  LeaderboardEntry,
  LeagueInfo,
  MatchInfo,
  Prediction,
  Scorecard,
  StandingRow,
  TeamRankingRow,
  User,
} from './types';

export class ApiError extends Error {
  status: number;
  reason?: string;
  moderated?: boolean;

  constructor(
    message: string,
    status: number,
    extra?: { reason?: string; moderated?: boolean },
  ) {
    super(message);
    this.status = status;
    this.reason = extra?.reason;
    this.moderated = extra?.moderated;
  }
}

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    // ignore empty body
  }
  if (!res.ok) {
    throw new ApiError(
      String(data.error || `Request failed (${res.status})`),
      res.status,
      {
        reason: typeof data.reason === 'string' ? data.reason : undefined,
        moderated: Boolean(data.moderated),
      },
    );
  }
  return data as T;
}

export const api = {
  signup(email: string, password: string, name: string) {
    return request<{ token: string; user: User }>('/api/auth/signup', {
      method: 'POST',
      body: { email, password, name },
    });
  },
  login(email: string, password: string) {
    return request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  },
  me(token: string) {
    return request<{ user: User }>('/api/auth/me', { token });
  },
  getMatches() {
    return request<{ matches: MatchInfo[] }>('/api/matches');
  },
  getLeagues() {
    return request<{ leagues: LeagueInfo[]; years: number[] }>('/api/leagues');
  },
  getLeagueStandings(code: string, year: number) {
    return request<{
      league: LeagueInfo;
      year: number;
      availableYears: number[];
      champion: string | null;
      standings: StandingRow[];
      matches: MatchInfo[];
    }>(`/api/leagues/${encodeURIComponent(code)}/standings?year=${year}`);
  },
  getStandings(year = 2026) {
    return request<{
      tournament: string;
      season: string;
      year: number;
      availableYears: number[];
      standings: StandingRow[];
      rankings: TeamRankingRow[];
      ipl: {
        tournament: string;
        year: number;
        availableYears: number[];
        champion: string | null;
        standings: StandingRow[];
        rankings: TeamRankingRow[];
      };
      icc: {
        tournament: string;
        standings: StandingRow[];
        rankings: TeamRankingRow[];
      };
    }>(`/api/standings?year=${year}`);
  },
  getMatch(matchId: string) {
    return request<{ match: MatchInfo; scorecard: Scorecard; lastSeq: number }>(
      `/api/matches/${encodeURIComponent(matchId)}`,
    );
  },
  getBallsSince(matchId: string, since: number) {
    return request<{ matchId: string; since: number; lastSeq: number; balls: BallRecord[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/balls?since=${since}`,
    );
  },
  placePrediction(
    matchId: string,
    token: string,
    payload: { innings: 1 | 2; over: number; bucket: Bucket },
  ) {
    return request<{ prediction: Prediction }>(
      `/api/matches/${encodeURIComponent(matchId)}/predictions`,
      { method: 'POST', body: payload, token },
    );
  },
  getPredictions(matchId: string, token: string) {
    return request<{ matchId: string; predictions: Prediction[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/predictions`,
      { token },
    );
  },
  getLeaderboard(matchId: string) {
    return request<{ matchId: string; leaderboard: LeaderboardEntry[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/leaderboard`,
    );
  },
  getChat(matchId: string) {
    return request<{ matchId: string; messages: ChatMessage[] }>(
      `/api/matches/${encodeURIComponent(matchId)}/chat`,
    );
  },
  postChat(matchId: string, token: string, text: string) {
    return request<{ message: ChatMessage }>(
      `/api/matches/${encodeURIComponent(matchId)}/chat`,
      { method: 'POST', body: { text }, token },
    );
  },
  ask(matchId: string, question: string, token?: string | null) {
    return request<{
      answer: string;
      grounded: boolean;
      refused: boolean;
      provider: string;
    }>(`/api/matches/${encodeURIComponent(matchId)}/ask`, {
      method: 'POST',
      body: { question },
      token,
    });
  },
  simulate(
    matchId: string,
    token: string,
    body: {
      outcome?: BallOutcome;
      count?: number;
      action?: 'step' | 'pause' | 'resume' | 'reset';
    },
  ) {
    return request<{
      status?: string;
      paused?: boolean;
      balls?: BallRecord[];
      scorecard?: Scorecard;
    }>(`/api/matches/${encodeURIComponent(matchId)}/simulate`, {
      method: 'POST',
      body,
      token,
    });
  },
};
