import type { BallRecord, Scorecard } from './types';

export interface WinProbability {
  teamAShort: string;
  teamBShort: string;
  teamAPct: number;
  teamBPct: number;
  favoriteShort: string;
  summary: string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

/**
 * Deterministic T20 win probability estimate from live scorecard state.
 * Always sums to 100% and smoothly reacts to every ball, wicket, and run-rate shift.
 */
export function computeWinProbability(scorecard: Scorecard): WinProbability {
  const inn1 = scorecard.innings.find((i) => i.innings === 1);
  const teamAShort = inn1?.battingTeamShort ?? scorecard.battingTeamShort;
  const teamBShort = inn1?.bowlingTeamShort ?? scorecard.bowlingTeamShort;

  if (scorecard.status === 'completed' && scorecard.resultText) {
    if (/tied/i.test(scorecard.resultText)) {
      return {
        teamAShort,
        teamBShort,
        teamAPct: 50,
        teamBPct: 50,
        favoriteShort: 'TIE',
        summary: 'Match tied',
      };
    }
    const teamAWon =
      inn1 && scorecard.resultText.startsWith(inn1.battingTeam);
    return {
      teamAShort,
      teamBShort,
      teamAPct: teamAWon ? 100 : 0,
      teamBPct: teamAWon ? 0 : 100,
      favoriteShort: teamAWon ? teamAShort : teamBShort,
      summary: scorecard.resultText,
    };
  }

  const maxBalls = Math.max(6, scorecard.maxOvers * 6);
  const parRate = 9.0; // lively short-format par RPO

  if (scorecard.currentInnings === 1) {
    if (scorecard.legalBalls === 0) {
      return {
        teamAShort,
        teamBShort,
        teamAPct: 50,
        teamBPct: 50,
        favoriteShort: 'EVEN',
        summary: 'Even contest at start',
      };
    }
    const expectedRunsSoFar = (scorecard.legalBalls / 6) * parRate;
    const runDelta = scorecard.runs - expectedRunsSoFar;
    const wicketPenalty = scorecard.wickets * 4.8;
    const score = (runDelta - wicketPenalty) * 0.085;
    const teamAPct = Math.round(clamp(sigmoid(score) * 100, 12, 88));
    const teamBPct = 100 - teamAPct;
    return {
      teamAShort,
      teamBShort,
      teamAPct,
      teamBPct,
      favoriteShort: teamAPct >= 50 ? teamAShort : teamBShort,
      summary:
        Math.abs(teamAPct - 50) <= 4
          ? 'Neck and neck'
          : `${teamAPct > 50 ? teamAShort : teamBShort} ahead`,
    };
  }

  // Innings 2 chase model
  const runsNeeded = scorecard.runsNeeded ?? 0;
  const ballsLeft = scorecard.ballsRemaining ?? 0;
  const wicketsLeft = Math.max(0, 10 - scorecard.wickets);

  if (runsNeeded <= 0) {
    return {
      teamAShort,
      teamBShort,
      teamAPct: 0,
      teamBPct: 100,
      favoriteShort: teamBShort,
      summary: `${teamBShort} won`,
    };
  }
  if (ballsLeft <= 0 || wicketsLeft <= 0) {
    return {
      teamAShort,
      teamBShort,
      teamAPct: 100,
      teamBPct: 0,
      favoriteShort: teamAShort,
      summary: `${teamAShort} won`,
    };
  }

  const rrr = (runsNeeded * 6) / ballsLeft;
  const baseline = 8.6 + (wicketsLeft - 5) * 0.85;
  const advantageB = (baseline - rrr) * 0.34 + (ballsLeft / maxBalls) * 0.15;
  const teamBPct = Math.round(clamp(sigmoid(advantageB) * 100, 4, 96));
  const teamAPct = 100 - teamBPct;

  return {
    teamAShort,
    teamBShort,
    teamAPct,
    teamBPct,
    favoriteShort: teamBPct >= 50 ? teamBShort : teamAShort,
    summary:
      Math.abs(teamBPct - 50) <= 5
        ? 'Right in the balance'
        : `${teamBPct > 50 ? teamBShort : teamAShort} favored`,
  };
}

export interface PartnershipInfo {
  runs: number;
  balls: number;
}

export function computeCurrentPartnership(
  balls: BallRecord[],
  scorecard: Scorecard,
): PartnershipInfo {
  const innBalls = balls.filter(
    (b) => b.cycle === scorecard.cycle && b.innings === scorecard.currentInnings,
  );
  let lastWicketIdx = -1;
  for (let i = innBalls.length - 1; i >= 0; i--) {
    if (innBalls[i].isWicket) {
      lastWicketIdx = i;
      break;
    }
  }
  const standBalls = innBalls.slice(lastWicketIdx + 1);
  const runs = standBalls.reduce((sum, b) => sum + b.totalRuns, 0);
  const legalOrNoBall = standBalls.filter((b) => b.extraType !== 'wide').length;
  return { runs, balls: legalOrNoBall };
}

export function computeProjectedScores(scorecard: Scorecard): {
  atCurrent: number;
  aggressive: number;
  conservative: number;
} | null {
  if (scorecard.currentInnings !== 1 || scorecard.legalBalls === 0) return null;
  const remainingOvers = Math.max(0, scorecard.maxOvers - scorecard.legalBalls / 6);
  const atCurrent = Math.round(scorecard.runs + remainingOvers * scorecard.runRate);
  const aggressive = Math.round(
    scorecard.runs + remainingOvers * (scorecard.runRate + 2),
  );
  const conservative = Math.round(
    scorecard.runs + remainingOvers * Math.max(4, scorecard.runRate - 1.5),
  );
  return { atCurrent, aggressive, conservative };
}

export interface RibbonGroup {
  key: string;
  over: number;
  outcomes: string[];
  runs: number;
}

export function buildRecentRibbon(
  balls: BallRecord[],
  scorecard: Scorecard,
): RibbonGroup[] {
  const innBalls = balls.filter(
    (b) => b.cycle === scorecard.cycle && b.innings === scorecard.currentInnings,
  );
  const recent = innBalls.slice(-18);
  const groups: RibbonGroup[] = [];
  const map = new Map<number, RibbonGroup>();
  for (const b of recent) {
    let g = map.get(b.over);
    if (!g) {
      g = { key: `${b.innings}-${b.over}`, over: b.over, outcomes: [], runs: 0 };
      map.set(b.over, g);
      groups.push(g);
    }
    g.outcomes.push(b.outcome);
    g.runs += b.totalRuns;
  }
  return groups.slice(-3);
}
