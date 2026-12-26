import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { moderateChatMessage, verifyNumbersGrounded } from '../src/ai';
import { hashPassword, signToken, verifyPassword, verifyToken } from '../src/auth';
import { SlidingWindowRateLimiter } from '../src/chat';
import {
  bucketForRuns,
  computeRunRate,
  computeScorecard,
  formatOvers,
  scoreBucketPrediction,
} from '../src/cricket';
import type { BallRecord, MatchRow } from '../src/types';

function makeMatch(maxOvers = 6): MatchRow {
  return {
    id: 'test',
    title: 'Mumbai Mavericks vs Bengaluru Challengers',
    shortTitle: 'MM vs BC',
    teamA: 'Mumbai Mavericks',
    teamAShort: 'MM',
    teamB: 'Bengaluru Challengers',
    teamBShort: 'BC',
    venue: 'Wankhede',
    maxOvers,
    status: 'live',
    currentCycle: 1,
    paused: false,
    isDemo: false,
    createdAt: new Date().toISOString(),
  };
}

function makeBall(overrides: Partial<BallRecord> & { seq: number }): BallRecord {
  return {
    id: overrides.seq,
    matchId: 'test',
    cycle: 1,
    seq: overrides.seq,
    innings: overrides.innings ?? 1,
    over: overrides.over ?? 1,
    ballInOver: overrides.ballInOver ?? 1,
    overBall: overrides.overBall ?? '0.1',
    batter: overrides.batter ?? 'R. Sharma',
    nonStriker: overrides.nonStriker ?? 'I. Kishan',
    bowler: overrides.bowler ?? 'M. Siraj',
    runsBat: overrides.runsBat ?? 0,
    extras: overrides.extras ?? 0,
    extraType: overrides.extraType ?? 'none',
    totalRuns: overrides.totalRuns ?? (overrides.runsBat ?? 0) + (overrides.extras ?? 0),
    isLegal: overrides.isLegal ?? true,
    isWicket: overrides.isWicket ?? false,
    wicketType: overrides.wicketType ?? null,
    wicketPlayer: overrides.wicketPlayer ?? null,
    outcome: overrides.outcome ?? '0',
    commentary: null,
    commentarySource: null,
    createdAt: new Date().toISOString(),
  };
}

describe('Auth utilities', () => {
  it('hashes and verifies passwords with per-user salts', () => {
    const h1 = hashPassword('supersecret');
    const h2 = hashPassword('supersecret');
    assert.notEqual(h1, h2);
    assert.equal(verifyPassword('supersecret', h1), true);
    assert.equal(verifyPassword('wrongpass', h1), false);
  });

  it('signs and verifies JWT tokens with roles', () => {
    const token = signToken({
      id: 'u-1',
      email: 'fan@example.com',
      name: 'Cricket Fan',
      role: 'fan',
      createdAt: '',
    });
    const payload = verifyToken(token);
    assert.ok(payload);
    assert.equal(payload.sub, 'u-1');
    assert.equal(payload.role, 'fan');
    assert.equal(verifyToken(token + 'tamper'), null);
  });
});

describe('Cricket scorecard math', () => {
  it('formats overs and run rate counting legal balls only', () => {
    assert.equal(formatOvers(0), '0.0');
    assert.equal(formatOvers(5), '0.5');
    assert.equal(formatOvers(6), '1.0');
    assert.equal(formatOvers(13), '2.1');
    assert.equal(computeRunRate(0, 0), 0);
    assert.equal(computeRunRate(12, 6), 12);
    assert.equal(computeRunRate(10, 4), 15);
  });

  it('excludes wides and no-balls from legal ball count while counting runs', () => {
    const match = makeMatch(6);
    const balls: BallRecord[] = [
      makeBall({ seq: 1, overBall: '0.1', runsBat: 4, outcome: '4', isLegal: true }),
      makeBall({
        seq: 2,
        overBall: '0.1Wd',
        runsBat: 0,
        extras: 1,
        extraType: 'wide',
        totalRuns: 1,
        outcome: 'Wd',
        isLegal: false,
      }),
      makeBall({
        seq: 3,
        overBall: '0.1Nb',
        runsBat: 1,
        extras: 1,
        extraType: 'noball',
        totalRuns: 2,
        outcome: 'Nb',
        isLegal: false,
      }),
      makeBall({ seq: 4, overBall: '0.2', runsBat: 6, outcome: '6', isLegal: true }),
      makeBall({
        seq: 5,
        overBall: '0.3',
        runsBat: 0,
        outcome: 'W',
        isLegal: true,
        isWicket: true,
        wicketType: 'bowled',
        wicketPlayer: 'R. Sharma',
      }),
    ];

    const sc = computeScorecard(match, balls);
    assert.equal(sc.runs, 13);
    assert.equal(sc.wickets, 1);
    assert.equal(sc.legalBalls, 3);
    assert.equal(sc.overs, '0.3');
    assert.equal(sc.runRate, 26);
    assert.equal(sc.innings[0].extras, 2);
    assert.equal(sc.innings[0].fours, 1);
    assert.equal(sc.innings[0].sixes, 1);
    // Wides must not count as balls faced by batter; no-ball does
    const rohit = sc.innings[0].batting.find((b) => b.name === 'R. Sharma')!;
    assert.equal(rohit.runs, 11);
    assert.equal(rohit.balls, 4);
    assert.equal(rohit.isOut, true);
  });
});

describe('Prediction buckets & scoring', () => {
  it('maps run totals to exact buckets', () => {
    assert.equal(bucketForRuns(0), '0-5');
    assert.equal(bucketForRuns(5), '0-5');
    assert.equal(bucketForRuns(6), '6-10');
    assert.equal(bucketForRuns(10), '6-10');
    assert.equal(bucketForRuns(11), '11+');
    assert.equal(bucketForRuns(24), '11+');
  });

  it('awards 10 exact, 3 adjacent, 0 opposite', () => {
    assert.equal(scoreBucketPrediction('0-5', '0-5'), 10);
    assert.equal(scoreBucketPrediction('6-10', '6-10'), 10);
    assert.equal(scoreBucketPrediction('11+', '11+'), 10);
    assert.equal(scoreBucketPrediction('0-5', '6-10'), 3);
    assert.equal(scoreBucketPrediction('6-10', '0-5'), 3);
    assert.equal(scoreBucketPrediction('6-10', '11+'), 3);
    assert.equal(scoreBucketPrediction('11+', '6-10'), 3);
    assert.equal(scoreBucketPrediction('0-5', '11+'), 0);
    assert.equal(scoreBucketPrediction('11+', '0-5'), 0);
  });
});

describe('Chat rate limiter & moderation', () => {
  it('allows 5 messages per 10 seconds then blocks the 6th', () => {
    const limiter = new SlidingWindowRateLimiter(5, 10_000);
    const t0 = 1_000_000;
    for (let i = 0; i < 5; i++) {
      assert.equal(limiter.check('demo:u1', t0 + i * 500).allowed, true);
    }
    const sixth = limiter.check('demo:u1', t0 + 3000);
    assert.equal(sixth.allowed, false);
    assert.ok(sixth.retryAfterMs > 0);
    // After window slides past first message, allowed again
    assert.equal(limiter.check('demo:u1', t0 + 10_100).allowed, true);
  });

  it('blocks abusive messages and allows normal cricket banter', async () => {
    const good = await moderateChatMessage('What a shot by Kohli! SIX!');
    assert.equal(good.allowed, true);
    const bad1 = await moderateChatMessage('you are an idiot and fuck you');
    assert.equal(bad1.allowed, false);
    const bad2 = await moderateChatMessage('k*i*l*l yourself');
    assert.equal(bad2.allowed, false);
  });
});

describe('AI anti-hallucination numeric guardrail', () => {
  it('accepts grounded numbers and rejects invented numbers', () => {
    const allowed = new Set(['42', '18', '2', '3', '233.33', '6.0']);
    assert.equal(
      verifyNumbersGrounded('Top scorer made 42 off 18 balls (SR 233.33).', allowed),
      true,
    );
    assert.equal(
      verifyNumbersGrounded('Top scorer made 99 off 18 balls.', allowed),
      false,
    );
  });
});
