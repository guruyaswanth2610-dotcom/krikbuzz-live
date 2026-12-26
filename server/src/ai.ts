import { config } from './config';
import { computeScorecard } from './cricket';
import type {
  BallRecord,
  InningsScorecard,
  InningsSummaryRecord,
  MatchRow,
  Scorecard,
} from './types';

async function callLlm(
  systemPrompt: string,
  userPrompt: string,
  options: { maxTokens?: number; temperature?: number; timeoutMs?: number } = {},
): Promise<string | null> {
  const { maxTokens = 200, temperature = 0.2, timeoutMs = 6000 } = options;
  const provider = config.llmProvider;
  if (provider === 'local') return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        config.geminiModel,
      )}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            maxOutputTokens: maxTokens,
            temperature,
          },
        }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return text || null;
    }

    const baseUrl =
      provider === 'groq'
        ? 'https://api.groq.com/openai/v1'
        : config.openaiBaseUrl;
    const apiKey =
      provider === 'groq' ? config.groqApiKey : config.openaiApiKey;
    const model =
      provider === 'groq' ? config.groqModel : config.openaiModel;

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: maxTokens,
        temperature,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ============================================================================
// M6a: Ball-by-ball Commentary (strictly from ball data, never blocks feed)
// ============================================================================
function deterministicCommentary(ball: BallRecord, scorecard: Scorecard): string {
  const prefix = `${ball.overBall}: ${ball.bowler} to ${ball.batter},`;
  const score = `${scorecard.battingTeamShort} ${scorecard.runs}/${scorecard.wickets} (${scorecard.overs})`;

  if (ball.isWicket) {
    const wt = ball.wicketType || 'out';
    if (wt === 'bowled') {
      return `${prefix} OUT! Knocked him over — stumps shattered! ${ball.batter} departs (${score}).`;
    }
    if (wt === 'lbw') {
      return `${prefix} OUT! Trapped dead in front, umpire raises the finger! (${score}).`;
    }
    if (wt === 'run out') {
      return `${prefix} OUT! Direct hit catches ${ball.wicketPlayer || ball.batter} short of the crease! (${score}).`;
    }
    return `${prefix} WICKET! ${ball.wicketPlayer || ball.batter} is ${wt} off ${ball.bowler}! Big breakthrough (${score}).`;
  }

  if (ball.extraType === 'wide') {
    const extraTxt = ball.totalRuns > 1 ? `${ball.totalRuns} runs added` : '1 extra run';
    return `${prefix} WIDE down the leg side, ${extraTxt}. Free ball to come (${score}).`;
  }

  if (ball.extraType === 'noball') {
    return `${prefix} NO BALL! Overstepped — ${ball.totalRuns} run${ball.totalRuns === 1 ? '' : 's'} off the delivery (${score}).`;
  }

  switch (ball.runsBat) {
    case 6:
      return `${prefix} SIX! Launched high over the ropes for a maximum! (${score}).`;
    case 4:
      return `${prefix} FOUR! Cracked cleanly through the gap to the fence! (${score}).`;
    case 3:
      return `${prefix} 3 runs! Great placement into the deep, hard running between the wickets (${score}).`;
    case 2:
      return `${prefix} 2 runs! Pushed into the pocket and they come back easily for two (${score}).`;
    case 1:
      return `${prefix} 1 run! Nudged gently to rotate strike (${score}).`;
    default:
      return `${prefix} DOT ball! Tight line and length, no run conceded (${score}).`;
  }
}

export async function generateBallCommentary(
  ball: BallRecord,
  scorecard: Scorecard,
): Promise<{ commentary: string; source: string }> {
  if (config.llmProvider !== 'local') {
    const payload = {
      overBall: ball.overBall,
      bowler: ball.bowler,
      batter: ball.batter,
      outcome: ball.outcome,
      runsBat: ball.runsBat,
      extras: ball.extras,
      extraType: ball.extraType,
      totalRuns: ball.totalRuns,
      isWicket: ball.isWicket,
      wicketType: ball.wicketType,
      team: scorecard.battingTeamShort,
      score: `${scorecard.runs}/${scorecard.wickets}`,
      overs: scorecard.overs,
    };
    const llmLine = await callLlm(
      'You are a crisp T20 cricket commentator. Write EXACTLY ONE lively sentence of commentary using ONLY the JSON ball facts provided. Never invent shot locations, fielding errors, speeds, or numbers not in the JSON.',
      `Ball JSON: ${JSON.stringify(payload)}`,
      { maxTokens: 65, temperature: 0.4, timeoutMs: 4000 },
    );
    if (llmLine) {
      const cleaned = llmLine.replace(/\s+/g, ' ').replace(/^["']|["']$/g, '').trim();
      if (cleaned.length > 0 && cleaned.length <= 240) {
        return { commentary: cleaned, source: config.llmProvider };
      }
    }
  }
  return {
    commentary: deterministicCommentary(ball, scorecard),
    source: 'local-grounded',
  };
}

// ============================================================================
// G2: AI Innings Summary (3 highlights when an innings ends)
// ============================================================================
export async function generateInningsSummary(
  match: MatchRow,
  innings: InningsScorecard,
  cycle: number,
): Promise<InningsSummaryRecord> {
  const topBatter = [...innings.batting].sort(
    (a, b) => b.runs - a.runs || a.balls - b.balls,
  )[0];
  const topBowler = [...innings.bowling].sort(
    (a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded,
  )[0];
  const bestOver = [...innings.overSummaries].sort(
    (a, b) => b.runs - a.runs,
  )[0];

  const fallbackHighlights: string[] = [];
  if (topBatter) {
    fallbackHighlights.push(
      `Top scorer: ${topBatter.name} made ${topBatter.runs} off ${topBatter.balls} balls (${topBatter.fours}×4, ${topBatter.sixes}×6, SR ${topBatter.strikeRate}).`,
    );
  }
  if (topBowler) {
    fallbackHighlights.push(
      `Pick of the bowlers: ${topBowler.name} took ${topBowler.wickets}/${topBowler.runsConceded} in ${topBowler.overs} overs (econ ${topBowler.economy}).`,
    );
  }
  if (bestOver) {
    fallbackHighlights.push(
      `Biggest over: Over ${bestOver.over} yielded ${bestOver.runs} run${bestOver.runs === 1 ? '' : 's'} (${bestOver.balls.join(' ')}) — total boundaries: ${innings.fours} fours, ${innings.sixes} sixes.`,
    );
  }
  while (fallbackHighlights.length < 3) {
    fallbackHighlights.push(
      `Run rate finish: ${innings.battingTeam} scored at ${innings.runRate} RPO with ${innings.extras} extra${innings.extras === 1 ? '' : 's'}.`,
    );
  }

  const fallbackSummary =
    innings.innings === 1
      ? `${innings.battingTeam} posted ${innings.runs}/${innings.wickets} in ${innings.overs} overs (CRR ${innings.runRate}), setting ${innings.bowlingTeam} a target of ${innings.runs + 1}.`
      : `${innings.battingTeam} finished on ${innings.runs}/${innings.wickets} in ${innings.overs} overs (CRR ${innings.runRate}) in the chase.`;

  if (config.llmProvider !== 'local') {
    const facts = {
      innings: innings.innings,
      battingTeam: innings.battingTeam,
      bowlingTeam: innings.bowlingTeam,
      runs: innings.runs,
      wickets: innings.wickets,
      overs: innings.overs,
      runRate: innings.runRate,
      fours: innings.fours,
      sixes: innings.sixes,
      extras: innings.extras,
      topBatter,
      topBowler,
      bestOver,
    };
    const raw = await callLlm(
      'Return STRICT JSON ONLY: {"summary": "1 sentence", "highlights": ["h1", "h2", "h3"]}. Use ONLY the exact stats and names provided. Do NOT invent any number.',
      JSON.stringify(facts),
      { maxTokens: 250, temperature: 0.2, timeoutMs: 5000 },
    );
    if (raw) {
      try {
        const jsonStr = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const parsed = JSON.parse(jsonStr) as {
          summary?: string;
          highlights?: string[];
        };
        if (
          parsed.summary &&
          Array.isArray(parsed.highlights) &&
          parsed.highlights.length >= 3 &&
          verifyNumbersGrounded(
            `${parsed.summary} ${parsed.highlights.join(' ')}`,
            collectAllowedNumbers(facts),
          )
        ) {
          return {
            matchId: match.id,
            cycle,
            innings: innings.innings,
            team: innings.battingTeam,
            summary: parsed.summary.trim(),
            highlights: parsed.highlights.slice(0, 3).map((h) => String(h).trim()),
            totalRuns: innings.runs,
            wickets: innings.wickets,
            overs: innings.overs,
            runRate: innings.runRate,
            createdAt: new Date().toISOString(),
          };
        }
      } catch {
        // Fallback below
      }
    }
  }

  return {
    matchId: match.id,
    cycle,
    innings: innings.innings,
    team: innings.battingTeam,
    summary: fallbackSummary,
    highlights: fallbackHighlights.slice(0, 3),
    totalRuns: innings.runs,
    wickets: innings.wickets,
    overs: innings.overs,
    runRate: innings.runRate,
    createdAt: new Date().toISOString(),
  };
}

// ============================================================================
// M6b: Grounded "Ask the match" with Anti-Hallucination Guardrails
// ============================================================================
function collectAllowedNumbers(obj: unknown, set = new Set<string>()): Set<string> {
  if (obj === null || obj === undefined) return set;
  if (typeof obj === 'number' && Number.isFinite(obj)) {
    set.add(String(obj));
    set.add(String(Math.round(obj)));
    set.add(obj.toFixed(1));
    set.add(obj.toFixed(2));
    return set;
  }
  if (typeof obj === 'string') {
    const matches = obj.match(/\d+(?:\.\d+)?/g);
    if (matches) {
      for (const m of matches) set.add(m);
    }
    return set;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) collectAllowedNumbers(item, set);
    return set;
  }
  if (typeof obj === 'object') {
    for (const val of Object.values(obj as Record<string, unknown>)) {
      collectAllowedNumbers(val, set);
    }
  }
  return set;
}

/**
 * Post-generation anti-hallucination guardrail:
 * Ensures every numeric token in an LLM answer exists in the stored match facts.
 */
export function verifyNumbersGrounded(
  answer: string,
  allowedNumbers: Set<string>,
): boolean {
  const nums = answer.match(/\d+(?:\.\d+)?/g);
  if (!nums) return true;
  for (const n of nums) {
    // Allow small structural digits like 1st/2nd or "3 highlights" when in allowed
    if (allowedNumbers.has(n)) continue;
    // Also allow normalized float (e.g., 8.0 == 8)
    const asFloat = String(Number(n));
    if (allowedNumbers.has(asFloat)) continue;
    return false;
  }
  return true;
}

const OUT_OF_SCOPE_PATTERNS: RegExp[] = [
  /\b(weather|rain|temperature|humidity|forecast|wind)\b/i,
  /\b(ticket|price|seat|parking|crowd|attendance|capacity)\b/i,
  /\b(umpire|referee|commentator|coach|owner|sponsor|broadcast|channel)\b/i,
  /\b(toss|won the toss|coin flip)\b/i,
  /\b(career|lifetime|all[- ]time|world cup|ipl|odi|test match|last year|previous season|next match|schedule|upcoming)\b/i,
  /\b(salary|net worth|age|wife|family|birthday|height|born|personal|injury|fitness)\b/i,
  /\b(president|prime minister|stock|bitcoin|recipe|capital of|who won 20)\b/i,
  /\b(pitch report|dew factor|drs|hawkeye|speed|kmph|mph|ball speed|distance of six|metres|meters)\b/i,
];

export interface AskResult {
  answer: string;
  grounded: boolean;
  refused: boolean;
  provider: string;
}

export async function askTheMatch(
  match: MatchRow,
  cycleBalls: BallRecord[],
  question: string,
): Promise<AskResult> {
  const q = question.trim();
  if (!q) {
    return {
      answer: 'Please ask a question about the current match (for example: "Who is the top scorer?" or "What is the current run rate?").',
      grounded: true,
      refused: true,
      provider: 'local-grounded',
    };
  }

  const scorecard = computeScorecard(match, cycleBalls);
  const allBatters = scorecard.innings.flatMap((inn) =>
    inn.batting.map((b) => ({ ...b, team: inn.battingTeam, innings: inn.innings })),
  );
  const allBowlers = scorecard.innings.flatMap((inn) =>
    inn.bowling.map((b) => ({ ...b, team: inn.bowlingTeam, innings: inn.innings })),
  );

  const facts = {
    matchTitle: match.title,
    venue: match.venue,
    maxOvers: match.maxOvers,
    status: scorecard.status,
    resultText: scorecard.resultText,
    currentInnings: scorecard.currentInnings,
    battingTeam: scorecard.battingTeam,
    bowlingTeam: scorecard.bowlingTeam,
    score: `${scorecard.runs}/${scorecard.wickets}`,
    runs: scorecard.runs,
    wickets: scorecard.wickets,
    overs: scorecard.overs,
    legalBalls: scorecard.legalBalls,
    runRate: scorecard.runRate,
    target: scorecard.target,
    runsNeeded: scorecard.runsNeeded,
    ballsRemaining: scorecard.ballsRemaining,
    requiredRunRate: scorecard.requiredRunRate,
    striker: scorecard.striker,
    nonStriker: scorecard.nonStriker,
    currentBowler: scorecard.currentBowler,
    totalFours: scorecard.innings.reduce((s, i) => s + i.fours, 0),
    totalSixes: scorecard.innings.reduce((s, i) => s + i.sixes, 0),
    totalExtras: scorecard.innings.reduce((s, i) => s + i.extras, 0),
    innings: scorecard.innings.map((inn) => ({
      innings: inn.innings,
      battingTeam: inn.battingTeam,
      bowlingTeam: inn.bowlingTeam,
      runs: inn.runs,
      wickets: inn.wickets,
      overs: inn.overs,
      runRate: inn.runRate,
      extras: inn.extras,
      fours: inn.fours,
      sixes: inn.sixes,
      batting: inn.batting.map((b) => ({
        name: b.name,
        runs: b.runs,
        balls: b.balls,
        fours: b.fours,
        sixes: b.sixes,
        strikeRate: b.strikeRate,
        dismissal: b.dismissal,
      })),
      bowling: inn.bowling.map((b) => ({
        name: b.name,
        overs: b.overs,
        maidens: b.maidens,
        runsConceded: b.runsConceded,
        wickets: b.wickets,
        economy: b.economy,
      })),
      fallOfWickets: inn.fallOfWickets,
      overSummaries: inn.overSummaries.map((o) => ({
        over: o.over,
        runs: o.runs,
        wickets: o.wickets,
        balls: o.balls,
      })),
    })),
    recentBalls: cycleBalls.slice(-6).map((b) => ({
      overBall: b.overBall,
      bowler: b.bowler,
      batter: b.batter,
      outcome: b.outcome,
      totalRuns: b.totalRuns,
    })),
  };

  // Strict refusal for out-of-scope questions that stored match data cannot answer
  if (OUT_OF_SCOPE_PATTERNS.some((re) => re.test(q))) {
    return {
      answer:
        "I can't answer that from the stored match data. I only have live ball-by-ball deliveries, scores, batting/bowling figures, overs, boundaries, extras, wickets, and run rates for this match.",
      grounded: true,
      refused: true,
      provider: 'local-grounded',
    };
  }

  if (cycleBalls.length === 0) {
    return {
      answer: `No deliveries have been bowled yet in ${match.title}. Once the first ball is bowled, ask me about scores, top scorers, bowlers, or overs!`,
      grounded: true,
      refused: true,
      provider: 'local-grounded',
    };
  }

  // Try deterministic answer first to check if we recognize the exact query,
  // and if an LLM provider is configured, allow LLM phrasing with strict numeric guardrail!
  const deterministic = answerFromFacts(q, match, scorecard, cycleBalls, allBatters, allBowlers);

  if (config.llmProvider !== 'local') {
    const allowedNumbers = collectAllowedNumbers(facts);
    // Allow standard structural numbers 1, 2, 3, 4, 6
    ['0', '1', '2', '3', '4', '6', '10'].forEach((n) => allowedNumbers.add(n));
    const llmAnswer = await callLlm(
      `You are Krikbuzz Live's grounded cricket analyst.
Rules:
1. Answer the user's question using ONLY the exact numbers, names, and facts in the JSON below.
2. NEVER invent, guess, extrapolate, or recall outside statistics.
3. If the JSON does NOT contain enough information to answer the question, start your reply with "CANNOT_ANSWER:" and explain briefly what is unavailable.
4. Keep the answer concise (1-3 sentences).`,
      `Match Data JSON:\n${JSON.stringify(facts)}\n\nQuestion: ${q}`,
      { maxTokens: 180, temperature: 0.1, timeoutMs: 6000 },
    );
    if (llmAnswer) {
      if (/^CANNOT_ANSWER:/i.test(llmAnswer)) {
        return {
          answer:
            llmAnswer.replace(/^CANNOT_ANSWER:\s*/i, '').trim() ||
            "I can't answer that from the stored match data.",
          grounded: true,
          refused: true,
          provider: config.llmProvider,
        };
      }
      if (verifyNumbersGrounded(llmAnswer, allowedNumbers)) {
        return {
          answer: llmAnswer,
          grounded: true,
          refused: false,
          provider: config.llmProvider,
        };
      }
      // Guardrail triggered! Fall back to verified deterministic engine
    }
  }

  return deterministic;
}

function answerFromFacts(
  q: string,
  match: MatchRow,
  scorecard: Scorecard,
  cycleBalls: BallRecord[],
  allBatters: Array<{
    name: string;
    runs: number;
    balls: number;
    fours: number;
    sixes: number;
    strikeRate: number;
    isOut: boolean;
    dismissal: string;
    team: string;
    innings: 1 | 2;
  }>,
  allBowlers: Array<{
    name: string;
    overs: string;
    legalBalls: number;
    maidens: number;
    runsConceded: number;
    wickets: number;
    economy: number;
    team: string;
    innings: 1 | 2;
  }>,
): AskResult {
  const lower = q.toLowerCase();

  // Check if asking about a specific player by last name or full name
  const matchedBatter = allBatters.find((b) => {
    const parts = b.name.toLowerCase().replace('.', '').split(/\s+/);
    const surname = parts[parts.length - 1];
    return (
      lower.includes(b.name.toLowerCase()) ||
      (surname.length >= 4 && new RegExp(`\\b${surname}\\b`, 'i').test(lower))
    );
  });
  const matchedBowler = allBowlers.find((b) => {
    const parts = b.name.toLowerCase().replace('.', '').split(/\s+/);
    const surname = parts[parts.length - 1];
    return (
      lower.includes(b.name.toLowerCase()) ||
      (surname.length >= 4 && new RegExp(`\\b${surname}\\b`, 'i').test(lower))
    );
  });

  if (
    (matchedBatter || matchedBowler) &&
    !/top scorer|most runs|highest scorer|most wickets|top bowler|best bowler|wicket taker/.test(lower)
  ) {
    const parts: string[] = [];
    if (matchedBatter) {
      parts.push(
        `${matchedBatter.name} (${matchedBatter.team}) has scored ${matchedBatter.runs} off ${matchedBatter.balls} balls (${matchedBatter.fours} fours, ${matchedBatter.sixes} sixes, SR ${matchedBatter.strikeRate}) — ${matchedBatter.isOut ? matchedBatter.dismissal : 'not out'}.`,
      );
    }
    if (matchedBowler) {
      parts.push(
        `With the ball, ${matchedBowler.name} (${matchedBowler.team}) has figures of ${matchedBowler.wickets}/${matchedBowler.runsConceded} in ${matchedBowler.overs} overs (economy ${matchedBowler.economy}).`,
      );
    }
    return {
      answer: parts.join(' '),
      grounded: true,
      refused: false,
      provider: 'local-grounded',
    };
  }

  // Top scorer / most runs
  if (/(top|highest|leading|best)\s+(run\s*)?scor|most\s+runs|orange\s+cap/.test(lower)) {
    const sorted = [...allBatters].sort(
      (a, b) => b.runs - a.runs || a.balls - b.balls,
    );
    const top = sorted[0];
    if (!top) {
      return {
        answer: 'No batting figures are recorded yet.',
        grounded: true,
        refused: true,
        provider: 'local-grounded',
      };
    }
    const runnerUp = sorted[1];
    let answer = `${top.name} (${top.team}) is the top scorer with ${top.runs} runs off ${top.balls} balls (${top.fours} fours, ${top.sixes} sixes, SR ${top.strikeRate}).`;
    if (runnerUp && runnerUp.runs > 0) {
      answer += ` Next is ${runnerUp.name} (${runnerUp.team}) with ${runnerUp.runs} off ${runnerUp.balls} balls.`;
    }
    return { answer, grounded: true, refused: false, provider: 'local-grounded' };
  }

  // Top wicket-taker / best bowler
  if (/(top|best|highest|leading)\s+bowler|most\s+wickets|wicket\s*taker|purple\s+cap|bowling\s+figures/.test(lower)) {
    const sorted = [...allBowlers].sort(
      (a, b) =>
        b.wickets - a.wickets ||
        a.runsConceded - b.runsConceded ||
        a.economy - b.economy,
    );
    const top = sorted[0];
    if (!top) {
      return {
        answer: 'No bowling figures are recorded yet.',
        grounded: true,
        refused: true,
        provider: 'local-grounded',
      };
    }
    if (top.wickets === 0) {
      return {
        answer: `No bowler has taken a wicket yet. The most economical bowler is ${[...allBowlers].sort((a, b) => a.economy - b.economy)[0].name} (${[...allBowlers].sort((a, b) => a.economy - b.economy)[0].economy} econ in ${[...allBowlers].sort((a, b) => a.economy - b.economy)[0].overs} overs).`,
        grounded: true,
        refused: false,
        provider: 'local-grounded',
      };
    }
    return {
      answer: `${top.name} (${top.team}) leads the bowling with ${top.wickets} wicket${top.wickets === 1 ? '' : 's'} for ${top.runsConceded} runs in ${top.overs} overs (economy ${top.economy}).`,
      grounded: true,
      refused: false,
      provider: 'local-grounded',
    };
  }

  // Specific over lookup e.g. "over 2"
  const overMatch = lower.match(/\bover\s*(\d+)\b/);
  if (overMatch) {
    const overNum = Number(overMatch[1]);
    const activeInn = scorecard.innings[scorecard.innings.length - 1];
    const ov = activeInn.overSummaries.find((o) => o.over === overNum);
    if (!ov) {
      return {
        answer: `Over ${overNum} has not been bowled yet in innings ${activeInn.innings}.`,
        grounded: true,
        refused: true,
        provider: 'local-grounded',
      };
    }
    return {
      answer: `In innings ${activeInn.innings} (${activeInn.battingTeam}), over ${ov.over} produced ${ov.runs} run${ov.runs === 1 ? '' : 's'} and ${ov.wickets} wicket${ov.wickets === 1 ? '' : 's'} (${ov.balls.join(' ')}).`,
      grounded: true,
      refused: false,
      provider: 'local-grounded',
    };
  }

  // Boundaries / fours / sixes
  if (/six(es)?|four(s)?|boundar/.test(lower)) {
    const fours = scorecard.innings.reduce((s, i) => s + i.fours, 0);
    const sixes = scorecard.innings.reduce((s, i) => s + i.sixes, 0);
    const breakdown = scorecard.innings
      .map((i) => `${i.battingTeamShort}: ${i.fours} fours, ${i.sixes} sixes`)
      .join('; ');
    return {
      answer: `There have been ${fours} fours and ${sixes} sixes (${fours + sixes} total boundaries) in the match so far (${breakdown}).`,
      grounded: true,
      refused: false,
      provider: 'local-grounded',
    };
  }

  // Extras / wides / no-balls
  if (/extra|wide|no[- ]?ball/.test(lower)) {
    const wides = cycleBalls.filter((b) => b.extraType === 'wide').length;
    const noballs = cycleBalls.filter((b) => b.extraType === 'noball').length;
    const extras = scorecard.innings.reduce((s, i) => s + i.extras, 0);
    return {
      answer: `Total extras recorded: ${extras} (${wides} wide${wides === 1 ? '' : 's'}, ${noballs} no-ball${noballs === 1 ? '' : 's'}).`,
      grounded: true,
      refused: false,
      provider: 'local-grounded',
    };
  }

  // Last ball / recent balls
  if (/(last|recent|latest)\s*(ball|deliver|over|few)/.test(lower)) {
    const last = cycleBalls.slice(-6);
    const summary = last.map((b) => `${b.overBall} (${b.outcome})`).join(', ');
    return {
      answer: `Last ${last.length} ball${last.length === 1 ? '' : 's'}: ${summary}. Current score: ${scorecard.battingTeamShort} ${scorecard.runs}/${scorecard.wickets} (${scorecard.overs}).`,
      grounded: true,
      refused: false,
      provider: 'local-grounded',
    };
  }

  // Fall of wickets
  if (/fall of wicket|fow|who got out|wickets? lost|dismissal/.test(lower)) {
    const activeInn = scorecard.innings[scorecard.innings.length - 1];
    if (activeInn.fallOfWickets.length === 0) {
      return {
        answer: `${activeInn.battingTeam} have not lost any wickets yet (${activeInn.runs}/${activeInn.wickets} in ${activeInn.overs}).`,
        grounded: true,
        refused: false,
        provider: 'local-grounded',
      };
    }
    const list = activeInn.fallOfWickets
      .map((f) => `${f.wicketNumber}-${f.score} (${f.batter}, ${f.overBall})`)
      .join(', ');
    return {
      answer: `Fall of wickets for ${activeInn.battingTeam}: ${list}.`,
      grounded: true,
      refused: false,
      provider: 'local-grounded',
    };
  }

  // Target / chase / required run rate / winning
  if (/target|need|require|rrr|chase|win|winner|who.*winning|ahead/.test(lower)) {
    if (scorecard.status === 'completed' && scorecard.resultText) {
      return {
        answer: `Result: ${scorecard.resultText}.`,
        grounded: true,
        refused: false,
        provider: 'local-grounded',
      };
    }
    if (scorecard.target !== null && scorecard.runsNeeded !== null && scorecard.ballsRemaining !== null) {
      return {
        answer: `${scorecard.battingTeam} are chasing ${scorecard.target}. They need ${scorecard.runsNeeded} more run${scorecard.runsNeeded === 1 ? '' : 's'} from ${scorecard.ballsRemaining} ball${scorecard.ballsRemaining === 1 ? '' : 's'} (RRR ${scorecard.requiredRunRate}, CRR ${scorecard.runRate}).`,
        grounded: true,
        refused: false,
        provider: 'local-grounded',
      };
    }
    return {
      answer: `We are still in innings 1. ${scorecard.battingTeam} are ${scorecard.runs}/${scorecard.wickets} after ${scorecard.overs} overs (CRR ${scorecard.runRate}). A target will be set after innings 1 finishes.`,
      grounded: true,
      refused: false,
      provider: 'local-grounded',
    };
  }

  // Run rate / score / status / crease
  if (/score|run\s*rate|crr|how many runs|who is batting|who is bowling|crease|overs?|status|summary/.test(lower)) {
    const parts = [
      `${match.title}: ${scorecard.battingTeam} are ${scorecard.runs}/${scorecard.wickets} in ${scorecard.overs} overs (CRR ${scorecard.runRate}).`,
    ];
    if (scorecard.status === 'completed' && scorecard.resultText) {
      parts.push(scorecard.resultText + '.');
    } else if (scorecard.target !== null && scorecard.runsNeeded !== null) {
      parts.push(
        `Target ${scorecard.target}; need ${scorecard.runsNeeded} off ${scorecard.ballsRemaining} balls (RRR ${scorecard.requiredRunRate}).`,
      );
    } else {
      parts.push(
        `At the crease: ${scorecard.striker}*, ${scorecard.nonStriker}. Bowler: ${scorecard.currentBowler}.`,
      );
    }
    return {
      answer: parts.join(' '),
      grounded: true,
      refused: false,
      provider: 'local-grounded',
    };
  }

  // Default honest refusal when we cannot reliably answer from stored data
  return {
    answer:
      "I can't answer that from the stored match data. Try asking about the current score, run rate, top scorer, top bowler, specific player stats, boundaries, extras, last over, fall of wickets, or chase target.",
    grounded: true,
    refused: true,
    provider: 'local-grounded',
  };
}

// ============================================================================
// M5: Chat Moderation (blocks abuse with HTTP 422)
// ============================================================================
function normalizeForModeration(input: string): string {
  return input
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/[3]/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/[0]/g, 'o')
    .replace(/[$5]/g, 's')
    .replace(/[7]/g, 't')
    .replace(/[\*\._\-]+/g, '')
    .replace(/(.)\1{2,}/g, '$1$1');
}

const ABUSIVE_PATTERNS: Array<{ re: RegExp; reason: string }> = [
  {
    re: /\b(fuck|fucking|fucker|motherfucker|mf|stfu|fck|fuk)\b/i,
    reason: 'Profanity is not allowed in fan chat.',
  },
  {
    re: /\b(shit|bullshit|bitch|asshole|bastard|dick|prick|cunt|whore|slut|retard)\b/i,
    reason: 'Abusive language is not allowed in fan chat.',
  },
  {
    re: /\b(kill yourself|kys|go die|i will kill|i'll kill|murder you|bomb threat|shoot you|rape)\b/i,
    reason: 'Threats or violent harassment are strictly prohibited.',
  },
  {
    re: /\b(nigger|nigga|faggot|chink|paki|kike|terrorist)\b/i,
    reason: 'Hate speech or slurs are not allowed in fan chat.',
  },
  {
    re: /\b(idiot|stupid|loser|moron|trash|scam|fraud)\s+(you|all|fans|players|admin|u)\b|\byou\s+(are|r)\s+(an?\s+)?(idiot|stupid|moron|loser|garbage|trash)\b/i,
    reason: 'Personal harassment is not allowed in fan chat.',
  },
  {
    re: /\b(free crypto|buy bitcoin|whatsapp me|telegram group|click this link|double your money)\b/i,
    reason: 'Spam and promotional scams are blocked.',
  },
];

export interface ModerationResult {
  allowed: boolean;
  reason?: string;
  source: string;
}

export async function moderateChatMessage(
  text: string,
): Promise<ModerationResult> {
  const raw = text.trim();
  const normalized = normalizeForModeration(raw);

  for (const rule of ABUSIVE_PATTERNS) {
    if (rule.re.test(raw) || rule.re.test(normalized)) {
      return {
        allowed: false,
        reason: rule.reason,
        source: 'local-moderation',
      };
    }
  }

  // Secondary LLM moderation check if configured
  if (config.llmProvider !== 'local') {
    const verdict = await callLlm(
      'You are a strict chat moderator for a family-friendly live cricket fan chat. Reply with ONLY "ALLOW" if the message is respectful banter/sports talk, or "BLOCK: <short reason>" if it contains abuse, hate speech, harassment, threats, slurs, sexual content, or spam.',
      `Message: "${raw}"`,
      { maxTokens: 40, temperature: 0, timeoutMs: 3000 },
    );
    if (verdict) {
      if (/^BLOCK\b/i.test(verdict)) {
        const reason =
          verdict.replace(/^BLOCK\s*:?\s*/i, '').trim() ||
          'Message flagged by AI moderation.';
        return { allowed: false, reason, source: config.llmProvider };
      }
      return { allowed: true, source: config.llmProvider };
    }
  }

  return { allowed: true, source: 'local-moderation' };
}
