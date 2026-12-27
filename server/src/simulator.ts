import { generateBallCommentary, generateInningsSummary } from './ai';
import { config } from './config';
import {
  computeInningsScorecard,
  computeScorecard,
  deriveCreaseState,
} from './cricket';
import type { Database } from './db';
import type { MatchHub } from './hub';
import { scoreCompletedOver } from './predictions';
import type { BallOutcome, BallRecord, ExtraType, Scorecard } from './types';

const WICKET_TYPES = ['caught', 'bowled', 'lbw', 'caught behind', 'run out'];

function pickRandomOutcome(): BallOutcome {
  const r = Math.random();
  if (r < 0.25) return '0';
  if (r < 0.56) return '1';
  if (r < 0.68) return '2';
  if (r < 0.71) return '3';
  if (r < 0.83) return '4';
  if (r < 0.90) return '6';
  if (r < 0.95) return 'W';
  if (r < 0.98) return 'Wd';
  return 'Nb';
}

export interface BowlResult {
  ball: BallRecord;
  scorecard: Scorecard;
}

export class MatchSimulator {
  private readonly db: Database;
  private readonly hub: MatchHub;
  private demoTimer: NodeJS.Timeout | null = null;
  private resetTimers = new Map<string, NodeJS.Timeout>();
  private readonly inProgressMatches = new Set<string>();
  private tickCount = 0;

  constructor(db: Database, hub: MatchHub) {
    this.db = db;
    this.hub = hub;
  }

  startDemoLoop(): void {
    if (!config.demoEnabled) return;
    if (this.demoTimer) return;

    const interval = Math.max(500, Math.min(3000, config.demoBallIntervalMs));
    this.demoTimer = setInterval(() => {
      this.tickCount += 1;
      const liveMatches = this.db
        .listMatches()
        .filter((m) => m.isDemo && !m.paused);

      for (const match of liveMatches) {
        try {
          const cycleBalls = this.db.getCycleBalls(match.id, match.currentCycle);
          const scorecard = computeScorecard(match, cycleBalls);
          if (scorecard.status === 'completed') {
            this.scheduleDemoReset(match.id);
            continue;
          }
          // Always bowl demo every tick; stagger extra live matches slightly for natural rhythm
          if (match.id === 'demo' || this.tickCount % 1 === 0) {
            this.bowlNextBall(match.id);
          }
        } catch (err) {
          console.error(`[simulator] tick error for ${match.id}:`, err);
        }
      }
    }, interval);
    this.demoTimer.unref?.();
  }

  private scheduleDemoReset(matchId: string): void {
    if (this.resetTimers.has(matchId)) return;
    const timer = setTimeout(() => {
      this.resetTimers.delete(matchId);
      try {
        this.resetCycle(matchId);
      } catch (err) {
        console.error(`[simulator] reset error for ${matchId}:`, err);
      }
    }, config.demoRestartDelayMs);
    timer.unref?.();
    this.resetTimers.set(matchId, timer);
  }

  stop(): void {
    if (this.demoTimer) {
      clearInterval(this.demoTimer);
      this.demoTimer = null;
    }
    for (const timer of this.resetTimers.values()) {
      clearTimeout(timer);
    }
    this.resetTimers.clear();
  }

  resetCycle(matchId: string): Scorecard {
    const match = this.db.getMatch(matchId);
    if (!match) throw new Error(`Match not found: ${matchId}`);
    const nextCycle = this.db.startNextCycle(matchId);
    const updatedMatch = this.db.getMatch(matchId)!;
    const scorecard = computeScorecard(updatedMatch, [], []);
    this.hub.broadcast(matchId, {
      type: 'match_reset',
      matchId,
      cycle: nextCycle,
      lastSeq: this.db.getLastSeq(matchId),
      scorecard,
    });
    return scorecard;
  }

  bowlNextBall(matchId: string, forcedOutcome?: BallOutcome): BowlResult {
    if (this.inProgressMatches.has(matchId)) {
      throw new Error('Simulation busy for this match, try again');
    }
    this.inProgressMatches.add(matchId);

    try {
      const match = this.db.getMatch(matchId);
      if (!match) throw new Error(`Match not found: ${matchId}`);

      let cycleBalls = this.db.getCycleBalls(matchId, match.currentCycle);
      let preScorecard = computeScorecard(match, cycleBalls);

      // If previous cycle is completed, auto-start a fresh cycle on demand
      if (preScorecard.status === 'completed') {
        this.resetCycle(matchId);
        cycleBalls = [];
        preScorecard = computeScorecard(this.db.getMatch(matchId)!, []);
      }

      const freshMatch = this.db.getMatch(matchId)!;
      const inn1Balls = cycleBalls.filter((b) => b.innings === 1);
      const inn1Card = computeInningsScorecard(freshMatch, 1, inn1Balls, null);
      const innings: 1 | 2 = inn1Card.completed ? 2 : 1;
      const activeInnBalls = innings === 1 ? inn1Balls : cycleBalls.filter((b) => b.innings === 2);

      if (freshMatch.status === 'innings_break') {
        this.db.setMatchStatus(matchId, 'live');
      }

      const crease = deriveCreaseState(freshMatch, innings, activeInnBalls);
      const outcome = forcedOutcome || pickRandomOutcome();

      let runsBat = 0;
      let extras = 0;
      let extraType: ExtraType = 'none';
      let isLegal = true;
      let isWicket = false;
      let wicketType: string | null = null;
      let wicketPlayer: string | null = null;

      switch (outcome) {
        case '0':
        case '1':
        case '2':
        case '3':
        case '4':
        case '6':
          runsBat = Number(outcome);
          break;
        case 'W':
          isWicket = true;
          wicketType =
            WICKET_TYPES[Math.floor(Math.random() * WICKET_TYPES.length)];
          wicketPlayer = crease.striker;
          break;
        case 'Wd':
          extras = 1;
          extraType = 'wide';
          isLegal = false;
          break;
        case 'Nb':
          extras = 1;
          runsBat = Math.random() < 0.35 ? 1 : 0;
          extraType = 'noball';
          isLegal = false;
          break;
      }

      const totalRuns = runsBat + extras;
      const overNum = crease.nextOver;
      const ballInOver = isLegal
        ? crease.legalInCurrentOver + 1
        : crease.legalInCurrentOver;
      const overBase = overNum - 1;
      const overBall = isLegal
        ? `${overBase}.${ballInOver}`
        : `${overBase}.${crease.legalInCurrentOver}${outcome}`;

      // 1. Persist ball with strictly increasing `seq` FIRST
      const ball = this.db.insertBall({
        matchId,
        cycle: freshMatch.currentCycle,
        innings,
        over: overNum,
        ballInOver,
        overBall,
        batter: crease.striker,
        nonStriker: crease.nonStriker,
        bowler: crease.bowler,
        runsBat,
        extras,
        extraType,
        totalRuns,
        isLegal,
        isWicket,
        wicketType,
        wicketPlayer,
        outcome,
      });

      const updatedCycleBalls = [...cycleBalls, ball];
      const postSummaries = this.db.getInningsSummaries(
        matchId,
        freshMatch.currentCycle,
      );
      const scorecard = computeScorecard(
        freshMatch,
        updatedCycleBalls,
        postSummaries,
      );

      // Update persisted status transitions
      const postInn = scorecard.innings.find((i) => i.innings === innings);
      if (scorecard.status === 'completed') {
        this.db.setMatchStatus(matchId, 'completed');
      } else if (innings === 1 && postInn?.completed) {
        this.db.setMatchStatus(matchId, 'innings_break');
      } else {
        this.db.setMatchStatus(matchId, 'live');
      }

      // 2. IMMEDIATELY fan out ball over WebSocket (never blocked by AI!)
      this.hub.broadcast(matchId, {
        type: 'ball',
        matchId,
        cycle: ball.cycle,
        seq: ball.seq,
        innings: ball.innings,
        over: ball.over,
        ballInOver: ball.ballInOver,
        overBall: ball.overBall,
        batter: ball.batter,
        bowler: ball.bowler,
        runsBat: ball.runsBat,
        extras: ball.extras,
        extraType: ball.extraType,
        totalRuns: ball.totalRuns,
        isLegal: ball.isLegal,
        isWicket: ball.isWicket,
        outcome: ball.outcome,
        commentary: ball.commentary,
        createdAt: ball.createdAt,
        ball,
        scorecard,
      });

      // 3. Score predictions if the over just completed (or innings finished mid-over)
      const overFinished = (isLegal && ballInOver === 6) || Boolean(postInn?.completed);
      if (overFinished) {
        scoreCompletedOver(
          this.db,
          this.hub,
          matchId,
          freshMatch.currentCycle,
          innings,
          overNum,
        );
      }

      // 4. Async non-blocking AI commentary (M6a)
      void this.attachCommentaryAsync(matchId, ball, scorecard);

      // 5. Async non-blocking AI innings summary when an innings ends (G2)
      if (postInn?.completed) {
        const alreadySaved = postSummaries.some((s) => s.innings === innings);
        if (!alreadySaved) {
          void this.attachInningsSummaryAsync(
            freshMatch,
            postInn,
            freshMatch.currentCycle,
          );
        }
      }

      if (freshMatch.isDemo && scorecard.status === 'completed') {
        this.scheduleDemoReset(freshMatch.id);
      }

      return { ball, scorecard };
    } finally {
      this.inProgressMatches.delete(matchId);
    }
  }

  private async attachCommentaryAsync(
    matchId: string,
    ball: BallRecord,
    scorecard: Scorecard,
  ): Promise<void> {
    try {
      const { commentary, source } = await generateBallCommentary(
        ball,
        scorecard,
      );
      this.db.updateBallCommentary(matchId, ball.seq, commentary, source);
      this.hub.broadcast(matchId, {
        type: 'commentary',
        matchId,
        seq: ball.seq,
        commentary,
        source,
      });
    } catch (err) {
      console.warn('[ai] commentary failed:', err);
    }
  }

  private async attachInningsSummaryAsync(
    match: ReturnType<Database['getMatch']> & object,
    innings: Scorecard['innings'][number],
    cycle: number,
  ): Promise<void> {
    try {
      const summary = await generateInningsSummary(match, innings, cycle);
      this.db.saveInningsSummary(summary);
      this.hub.broadcast(match.id, {
        type: 'innings_summary',
        matchId: match.id,
        summary,
      });
    } catch (err) {
      console.warn('[ai] innings summary failed:', err);
    }
  }
}
