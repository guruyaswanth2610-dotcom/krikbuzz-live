import type {
  BallRecord,
  BattingRow,
  BowlingRow,
  Bucket,
  FallOfWicket,
  InningsScorecard,
  InningsSummaryRecord,
  MatchRow,
  OverSummary,
  Scorecard,
} from './types';

export const TEAM_LINEUPS = {
  teamA: {
    name: 'Mumbai Mavericks',
    short: 'MM',
    batters: [
      'R. Sharma',
      'I. Kishan',
      'S. Yadav',
      'T. Varma',
      'H. Pandya',
      'T. David',
      'N. Wadhera',
      'J. Bumrah',
      'P. Chawla',
      'G. Coetzee',
      'A. Madhwal',
    ],
    bowlers: ['J. Bumrah', 'H. Pandya', 'G. Coetzee', 'P. Chawla', 'A. Madhwal'],
  },
  teamB: {
    name: 'Bengaluru Challengers',
    short: 'BC',
    batters: [
      'V. Kohli',
      'F. du Plessis',
      'R. Patidar',
      'G. Maxwell',
      'D. Karthik',
      'C. Green',
      'M. Lomror',
      'M. Siraj',
      'Y. Dayal',
      'K. Sharma',
      'L. Ferguson',
    ],
    bowlers: ['M. Siraj', 'Y. Dayal', 'L. Ferguson', 'G. Maxwell', 'K. Sharma'],
  },
};

const MATCH_LINEUPS: Record<
  string,
  {
    aBat: string[];
    aBowl: string[];
    bBat: string[];
    bBowl: string[];
  }
> = {
  'live-ind-aus': {
    aBat: [
      'Y. Jaiswal',
      'R. Sharma',
      'V. Kohli',
      'S. Yadav',
      'R. Pant',
      'H. Pandya',
      'R. Jadeja',
      'A. Patel',
      'J. Bumrah',
      'A. Singh',
      'K. Yadav',
    ],
    aBowl: ['J. Bumrah', 'A. Singh', 'H. Pandya', 'K. Yadav', 'A. Patel'],
    bBat: [
      'T. Head',
      'M. Marsh',
      'S. Smith',
      'G. Maxwell',
      'M. Stoinis',
      'T. David',
      'M. Wade',
      'P. Cummins',
      'M. Starc',
      'A. Zampa',
      'J. Hazlewood',
    ],
    bBowl: ['M. Starc', 'P. Cummins', 'J. Hazlewood', 'G. Maxwell', 'A. Zampa'],
  },
  'live-mi-csk': {
    aBat: [
      'R. Sharma',
      'I. Kishan',
      'S. Yadav',
      'T. Varma',
      'H. Pandya',
      'N. Dhir',
      'T. David',
      'M. Santner',
      'J. Bumrah',
      'T. Boult',
      'D. Chahar',
    ],
    aBowl: ['J. Bumrah', 'T. Boult', 'H. Pandya', 'D. Chahar', 'M. Santner'],
    bBat: [
      'R. Gaikwad',
      'D. Conway',
      'R. Ravindra',
      'S. Dube',
      'R. Jadeja',
      'MS Dhoni',
      'S. Curran',
      'R. Ashwin',
      'M. Pathirana',
      'K. Ahmed',
      'N. Ahmad',
    ],
    bBowl: ['M. Pathirana', 'K. Ahmed', 'R. Jadeja', 'R. Ashwin', 'S. Curran'],
  },
  'live-wpl': {
    aBat: [
      'S. Mandhana',
      'D. Wyatt',
      'E. Perry',
      'R. Ghosh',
      'K. Ahuja',
      'G. Wareham',
      'S. Patil',
      'R. Singh',
      'K. Garth',
      'E. Bisht',
      'P. Vastrakar',
    ],
    aBowl: ['R. Singh', 'E. Perry', 'G. Wareham', 'S. Patil', 'K. Garth'],
    bBat: [
      'H. Matthews',
      'Y. Bhatia',
      'N. Sciver-Brunt',
      'H. Kaur',
      'A. Kerr',
      'S. Sajana',
      'A. Kaur',
      'P. Vastrakar',
      'S. Ismail',
      'S. Ishaque',
      'J. Kalita',
    ],
    bBowl: ['S. Ismail', 'N. Sciver-Brunt', 'A. Kerr', 'H. Matthews', 'S. Ishaque'],
  },
};

export const VALID_BUCKETS: Bucket[] = ['0-5', '6-10', '11+'];

export function isValidBucket(val: unknown): val is Bucket {
  return typeof val === 'string' && VALID_BUCKETS.includes(val as Bucket);
}

export function bucketForRuns(runs: number): Bucket {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

export function scoreBucketPrediction(
  predicted: Bucket,
  actual: Bucket,
): number {
  const predIdx = VALID_BUCKETS.indexOf(predicted);
  const actIdx = VALID_BUCKETS.indexOf(actual);
  const diff = Math.abs(predIdx - actIdx);
  if (diff === 0) return 10;
  if (diff === 1) return 3;
  return 0;
}

export function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function computeRunRate(runs: number, legalBalls: number): number {
  if (legalBalls <= 0) return 0;
  return Number(((runs * 6) / legalBalls).toFixed(2));
}

export function getInningsTeams(
  match: MatchRow,
  innings: 1 | 2,
): {
  battingTeam: string;
  battingTeamShort: string;
  bowlingTeam: string;
  bowlingTeamShort: string;
  battingLineup: string[];
  bowlingLineup: string[];
} {
  const custom = MATCH_LINEUPS[match.id];
  const aBat = custom ? custom.aBat : TEAM_LINEUPS.teamA.batters;
  const aBowl = custom ? custom.aBowl : TEAM_LINEUPS.teamA.bowlers;
  const bBat = custom ? custom.bBat : TEAM_LINEUPS.teamB.batters;
  const bBowl = custom ? custom.bBowl : TEAM_LINEUPS.teamB.bowlers;

  if (innings === 1) {
    return {
      battingTeam: match.teamA,
      battingTeamShort: match.teamAShort,
      bowlingTeam: match.teamB,
      bowlingTeamShort: match.teamBShort,
      battingLineup: aBat,
      bowlingLineup: bBowl,
    };
  }
  return {
    battingTeam: match.teamB,
    battingTeamShort: match.teamBShort,
    bowlingTeam: match.teamA,
    bowlingTeamShort: match.teamAShort,
    battingLineup: bBat,
    bowlingLineup: aBowl,
  };
}

export function computeInningsScorecard(
  match: MatchRow,
  innings: 1 | 2,
  balls: BallRecord[],
  target: number | null,
): InningsScorecard {
  const teams = getInningsTeams(match, innings);
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  let extras = 0;
  let fours = 0;
  let sixes = 0;
  let dotBalls = 0;

  const batterMap = new Map<string, BattingRow>();
  const bowlerMap = new Map<string, BowlingRow>();
  const overMap = new Map<number, OverSummary>();
  const fallOfWickets: FallOfWicket[] = [];
  let battingOrderCounter = 0;

  const ensureBatter = (name: string): BattingRow => {
    let row = batterMap.get(name);
    if (!row) {
      battingOrderCounter += 1;
      row = {
        name,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        dismissal: 'not out',
        onStrike: false,
        battingOrder: battingOrderCounter,
      };
      batterMap.set(name, row);
    }
    return row;
  };

  const ensureBowler = (name: string): BowlingRow => {
    let row = bowlerMap.get(name);
    if (!row) {
      row = {
        name,
        legalBalls: 0,
        overs: '0.0',
        maidens: 0,
        runsConceded: 0,
        wickets: 0,
        economy: 0,
      };
      bowlerMap.set(name, row);
    }
    return row;
  };

  const overRunsByBowler = new Map<number, { bowler: string; runs: number; legalBalls: number }>();

  for (const ball of balls) {
    runs += ball.totalRuns;
    extras += ball.extras;
    if (ball.isLegal) legalBalls += 1;
    if (ball.isLegal && ball.totalRuns === 0 && !ball.isWicket) dotBalls += 1;
    if (ball.runsBat === 4) fours += 1;
    if (ball.runsBat === 6) sixes += 1;

    const batter = ensureBatter(ball.batter);
    ensureBatter(ball.nonStriker);
    // Wides do not count as a ball faced; legal balls and no-balls do
    if (ball.extraType !== 'wide') {
      batter.balls += 1;
    }
    batter.runs += ball.runsBat;
    if (ball.runsBat === 4) batter.fours += 1;
    if (ball.runsBat === 6) batter.sixes += 1;

    const bowler = ensureBowler(ball.bowler);
    bowler.runsConceded += ball.totalRuns;
    if (ball.isLegal) bowler.legalBalls += 1;

    const overStat = overRunsByBowler.get(ball.over) || {
      bowler: ball.bowler,
      runs: 0,
      legalBalls: 0,
    };
    overStat.runs += ball.totalRuns;
    if (ball.isLegal) overStat.legalBalls += 1;
    overRunsByBowler.set(ball.over, overStat);

    if (ball.isWicket) {
      wickets += 1;
      const outName = ball.wicketPlayer || ball.batter;
      const outBatter = ensureBatter(outName);
      outBatter.isOut = true;
      const wt = ball.wicketType || 'out';
      if (wt === 'run out') {
        outBatter.dismissal = `run out`;
      } else {
        outBatter.dismissal = `${wt} b ${ball.bowler}`;
        bowler.wickets += 1;
      }
      fallOfWickets.push({
        wicketNumber: wickets,
        score: runs,
        overBall: ball.overBall,
        batter: outName,
        bowler: ball.bowler,
        wicketType: wt,
      });
    }

    let ov = overMap.get(ball.over);
    if (!ov) {
      ov = {
        innings,
        over: ball.over,
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        balls: [],
        complete: false,
        bucket: '0-5',
      };
      overMap.set(ball.over, ov);
    }
    ov.runs += ball.totalRuns;
    if (ball.isWicket) ov.wickets += 1;
    if (ball.isLegal) ov.legalBalls += 1;
    ov.balls.push(ball.outcome);
  }

  for (const [, stat] of overRunsByBowler) {
    if (stat.legalBalls === 6 && stat.runs === 0) {
      const b = bowlerMap.get(stat.bowler);
      if (b) b.maidens += 1;
    }
  }

  const batting = Array.from(batterMap.values())
    .sort((a, b) => a.battingOrder - b.battingOrder)
    .map((b) => ({
      ...b,
      strikeRate: b.balls > 0 ? Number(((b.runs * 100) / b.balls).toFixed(2)) : 0,
    }));

  const bowling = Array.from(bowlerMap.values()).map((b) => ({
    ...b,
    overs: formatOvers(b.legalBalls),
    economy: computeRunRate(b.runsConceded, b.legalBalls),
  }));

  const maxLegalBalls = match.maxOvers * 6;
  const reachedTarget = target !== null && runs >= target;
  const completed =
    wickets >= 10 || legalBalls >= maxLegalBalls || reachedTarget;

  const overSummaries = Array.from(overMap.values())
    .sort((a, b) => a.over - b.over)
    .map((ov) => ({
      ...ov,
      complete: ov.legalBalls >= 6 || (completed && ov.over === Math.ceil(legalBalls / 6)),
      bucket: bucketForRuns(ov.runs),
    }));

  return {
    innings,
    battingTeam: teams.battingTeam,
    battingTeamShort: teams.battingTeamShort,
    bowlingTeam: teams.bowlingTeam,
    bowlingTeamShort: teams.bowlingTeamShort,
    runs,
    wickets,
    legalBalls,
    overs: formatOvers(legalBalls),
    runRate: computeRunRate(runs, legalBalls),
    extras,
    fours,
    sixes,
    dotBalls,
    completed,
    batting,
    bowling,
    fallOfWickets,
    overSummaries,
  };
}

/**
 * Determine the next crease state (striker, non-striker, bowler) after a sequence of balls.
 */
export function deriveCreaseState(
  match: MatchRow,
  innings: 1 | 2,
  balls: BallRecord[],
): {
  striker: string;
  nonStriker: string;
  bowler: string;
  nextOver: number;
  legalInCurrentOver: number;
  totalLegalBalls: number;
  wickets: number;
  runs: number;
  nextBatterIdx: number;
} {
  const teams = getInningsTeams(match, innings);
  let striker = teams.battingLineup[0];
  let nonStriker = teams.battingLineup[1];
  let nextBatterIdx = 2;
  let totalLegalBalls = 0;
  let wickets = 0;
  let runs = 0;

  for (const ball of balls) {
    runs += ball.totalRuns;
    if (ball.isLegal) totalLegalBalls += 1;

    // Odd runs swap strike
    if (ball.runsBat % 2 === 1) {
      [striker, nonStriker] = [nonStriker, striker];
    }

    if (ball.isWicket) {
      wickets += 1;
      const incoming =
        teams.battingLineup[nextBatterIdx] || `Batter ${nextBatterIdx + 1}`;
      nextBatterIdx += 1;
      const outName = ball.wicketPlayer || striker;
      if (outName === nonStriker) {
        nonStriker = incoming;
      } else {
        striker = incoming;
      }
    }

    // End of over swaps strike
    if (ball.isLegal && totalLegalBalls % 6 === 0) {
      [striker, nonStriker] = [nonStriker, striker];
    }
  }

  const legalInCurrentOver = totalLegalBalls % 6;
  const nextOver = Math.min(match.maxOvers, Math.floor(totalLegalBalls / 6) + 1);
  const bowlerIdx = (nextOver - 1) % teams.bowlingLineup.length;
  const bowler = teams.bowlingLineup[bowlerIdx];

  return {
    striker,
    nonStriker,
    bowler,
    nextOver,
    legalInCurrentOver,
    totalLegalBalls,
    wickets,
    runs,
    nextBatterIdx,
  };
}

export function computeScorecard(
  match: MatchRow,
  cycleBalls: BallRecord[],
  inningsSummaries: InningsSummaryRecord[] = [],
): Scorecard {
  const inn1Balls = cycleBalls.filter((b) => b.innings === 1);
  const inn2Balls = cycleBalls.filter((b) => b.innings === 2);

  const inn1 = computeInningsScorecard(match, 1, inn1Balls, null);
  const target = inn1.completed ? inn1.runs + 1 : null;
  const inn2 = computeInningsScorecard(match, 2, inn2Balls, target);

  const innings: InningsScorecard[] = [inn1];
  if (inn2Balls.length > 0 || inn1.completed) {
    innings.push(inn2);
  }

  const currentInnings: 1 | 2 =
    inn2Balls.length > 0 || (inn1.completed && match.status !== 'innings_break')
      ? 2
      : 1;
  const activeInn = currentInnings === 1 ? inn1 : inn2;
  const activeBalls = currentInnings === 1 ? inn1Balls : inn2Balls;

  const crease = deriveCreaseState(match, currentInnings, activeBalls);

  // Mark striker on batting card
  for (const row of activeInn.batting) {
    row.onStrike = !activeInn.completed && !row.isOut && row.name === crease.striker;
  }

  let status: Scorecard['status'] = 'live';
  let resultText: string | null = null;
  let runsNeeded: number | null = null;
  let ballsRemaining: number | null = null;
  let requiredRunRate: number | null = null;

  if (inn1.completed && inn2Balls.length === 0) {
    status = match.status === 'completed' ? 'completed' : 'innings_break';
  }

  if (target !== null && currentInnings === 2) {
    runsNeeded = Math.max(0, target - inn2.runs);
    ballsRemaining = Math.max(0, match.maxOvers * 6 - inn2.legalBalls);
    requiredRunRate =
      ballsRemaining > 0 && runsNeeded > 0
        ? Number(((runsNeeded * 6) / ballsRemaining).toFixed(2))
        : 0;
  }

  if (inn1.completed && inn2.completed) {
    status = 'completed';
    if (inn2.runs >= inn1.runs + 1) {
      const wktsLeft = Math.max(0, 10 - inn2.wickets);
      resultText = `${inn2.battingTeam} won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'}`;
    } else if (inn2.runs === inn1.runs) {
      resultText = 'Match tied!';
    } else {
      const margin = inn1.runs - inn2.runs;
      resultText = `${inn1.battingTeam} won by ${margin} run${margin === 1 ? '' : 's'}`;
    }
  }

  // Current over calculation (1-based)
  const completedOvers = Math.floor(activeInn.legalBalls / 6);
  const currentOver =
    activeBalls.length === 0
      ? 1
      : activeInn.completed
        ? Math.max(1, Math.ceil(activeInn.legalBalls / 6))
        : Math.min(match.maxOvers, completedOvers + 1);
  const currentOverLegalBalls = activeInn.completed
    ? 0
    : activeInn.legalBalls % 6;

  // Next open over for prediction (locked as soon as any ball of that over is bowled!)
  let nextOpenOver: { innings: 1 | 2; over: number } | null = null;
  if (status === 'completed') {
    nextOpenOver = null;
  } else if (currentInnings === 1) {
    if (activeInn.completed) {
      nextOpenOver = { innings: 2, over: 1 };
    } else if (activeBalls.length === 0) {
      nextOpenOver = { innings: 1, over: 1 };
    } else {
      const maxBowledOver = activeBalls[activeBalls.length - 1].over;
      if (maxBowledOver < match.maxOvers) {
        nextOpenOver = { innings: 1, over: maxBowledOver + 1 };
      } else {
        nextOpenOver = { innings: 2, over: 1 };
      }
    }
  } else {
    if (activeBalls.length === 0) {
      nextOpenOver = { innings: 2, over: 1 };
    } else {
      const maxBowledOver = activeBalls[activeBalls.length - 1].over;
      if (maxBowledOver < match.maxOvers) {
        nextOpenOver = { innings: 2, over: maxBowledOver + 1 };
      } else {
        nextOpenOver = null;
      }
    }
  }

  const currentOverBalls = activeBalls
    .filter((b) => b.over === currentOver)
    .map((b) => b.outcome);

  const lastSeq = cycleBalls.length > 0 ? cycleBalls[cycleBalls.length - 1].seq : 0;

  return {
    matchId: match.id,
    cycle: match.currentCycle,
    status,
    maxOvers: match.maxOvers,
    currentInnings,
    currentOver,
    currentOverLegalBalls,
    nextOpenOver,
    battingTeam: activeInn.battingTeam,
    battingTeamShort: activeInn.battingTeamShort,
    bowlingTeam: activeInn.bowlingTeam,
    bowlingTeamShort: activeInn.bowlingTeamShort,
    runs: activeInn.runs,
    wickets: activeInn.wickets,
    legalBalls: activeInn.legalBalls,
    overs: activeInn.overs,
    runRate: activeInn.runRate,
    target,
    runsNeeded,
    ballsRemaining,
    requiredRunRate,
    resultText,
    striker: crease.striker,
    nonStriker: crease.nonStriker,
    currentBowler: crease.bowler,
    currentOverBalls,
    lastSeq,
    innings,
    inningsSummaries,
  };
}
