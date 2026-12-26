import {
  bucketForRuns,
  computeScorecard,
  isValidBucket,
  scoreBucketPrediction,
} from './cricket';
import type { Database } from './db';
import type { MatchHub } from './hub';
import type { Bucket, PredictionRecord } from './types';

export interface PlacePredictionResult {
  ok: boolean;
  status: number;
  error?: string;
  prediction?: PredictionRecord;
}

export function placePrediction(
  db: Database,
  matchId: string,
  userId: string,
  input: { innings?: unknown; over?: unknown; bucket?: unknown },
): PlacePredictionResult {
  const match = db.getMatch(matchId);
  if (!match) {
    return { ok: false, status: 404, error: 'Match not found' };
  }

  const innings = Number(input.innings);
  const over = Number(input.over);
  if (innings !== 1 && innings !== 2) {
    return { ok: false, status: 400, error: 'innings must be 1 or 2' };
  }
  if (!Number.isInteger(over) || over < 1 || over > match.maxOvers) {
    return {
      ok: false,
      status: 400,
      error: `over must be an integer between 1 and ${match.maxOvers}`,
    };
  }
  if (!isValidBucket(input.bucket)) {
    return {
      ok: false,
      status: 400,
      error: 'bucket must be one of "0-5", "6-10", or "11+"',
    };
  }

  const cycleBalls = db.getCycleBalls(matchId, match.currentCycle);
  const scorecard = computeScorecard(match, cycleBalls);

  if (scorecard.status === 'completed') {
    return {
      ok: false,
      status: 409,
      error: 'Match is completed; predictions are closed for this cycle',
    };
  }

  // Locking rule: locked as soon as the requested innings is past OR any ball of that over has been bowled
  if (innings < scorecard.currentInnings) {
    return {
      ok: false,
      status: 409,
      error: `Predictions for innings ${innings} over ${over} are locked (innings finished)`,
    };
  }

  const existingBallsInOver = cycleBalls.some(
    (b) => b.innings === innings && b.over >= over,
  );
  if (existingBallsInOver) {
    return {
      ok: false,
      status: 409,
      error: `Predictions for innings ${innings} over ${over} are locked because the over has already started`,
    };
  }

  try {
    const prediction = db.createPrediction({
      matchId,
      cycle: match.currentCycle,
      userId,
      innings: innings as 1 | 2,
      over,
      bucket: input.bucket as Bucket,
    });
    return { ok: true, status: 201, prediction };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE constraint')) {
      return {
        ok: false,
        status: 409,
        error: `You already submitted a prediction for innings ${innings} over ${over}`,
      };
    }
    throw err;
  }
}

export function scoreCompletedOver(
  db: Database,
  hub: MatchHub,
  matchId: string,
  cycle: number,
  innings: 1 | 2,
  over: number,
): void {
  const overBalls = db.getBallsForOver(matchId, cycle, innings, over);
  if (overBalls.length === 0) return;

  const actualRuns = overBalls.reduce((sum, b) => sum + b.totalRuns, 0);
  const winningBucket = bucketForRuns(actualRuns);

  const pending = db.getPendingPredictionsForOver(matchId, cycle, innings, over);
  if (pending.length > 0) {
    for (const pred of pending) {
      const points = scoreBucketPrediction(pred.bucket, winningBucket);
      db.scorePrediction(pred.id, actualRuns, winningBucket, points);
    }
  }

  hub.broadcast(matchId, {
    type: 'prediction_scored',
    matchId,
    innings,
    over,
    actualRuns,
    winningBucket,
  });

  if (pending.length > 0) {
    const leaderboard = db.getLeaderboard(matchId);
    hub.broadcast(matchId, {
      type: 'leaderboard',
      matchId,
      leaderboard,
    });
  }
}
