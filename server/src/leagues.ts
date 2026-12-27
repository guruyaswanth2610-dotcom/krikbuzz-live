export interface LeagueMeta {
  code: string;
  name: string;
  shortName: string;
  gender: 'men' | 'women';
  country: string;
  format: 'T20';
  accent: string;
  seasons: number[];
}

export const LEAGUE_YEARS = [2026, 2025, 2024];

export const LEAGUES: LeagueMeta[] = [
  {
    code: 'IPL',
    name: 'Indian Premier League',
    shortName: 'IPL',
    gender: 'men',
    country: 'India',
    format: 'T20',
    accent: '#2563eb',
    seasons: LEAGUE_YEARS,
  },
  {
    code: 'WPL',
    name: "Women's Premier League",
    shortName: 'WPL',
    gender: 'women',
    country: 'India',
    format: 'T20',
    accent: '#ec4899',
    seasons: LEAGUE_YEARS,
  },
  {
    code: 'SA20',
    name: 'SA20 League',
    shortName: 'SA20',
    gender: 'men',
    country: 'South Africa',
    format: 'T20',
    accent: '#10b981',
    seasons: LEAGUE_YEARS,
  },
  {
    code: 'SA20W',
    name: "SA20 Women's",
    shortName: 'SA20 W',
    gender: 'women',
    country: 'South Africa',
    format: 'T20',
    accent: '#14b8a6',
    seasons: LEAGUE_YEARS,
  },
  {
    code: 'BBL',
    name: 'Big Bash League',
    shortName: 'BBL',
    gender: 'men',
    country: 'Australia',
    format: 'T20',
    accent: '#f59e0b',
    seasons: LEAGUE_YEARS,
  },
  {
    code: 'WBBL',
    name: "Women's Big Bash League",
    shortName: 'WBBL',
    gender: 'women',
    country: 'Australia',
    format: 'T20',
    accent: '#f97316',
    seasons: LEAGUE_YEARS,
  },
  {
    code: 'MLC',
    name: 'Major League Cricket',
    shortName: 'MLC',
    gender: 'men',
    country: 'USA',
    format: 'T20',
    accent: '#8b5cf6',
    seasons: LEAGUE_YEARS,
  },
  {
    code: 'WMLC',
    name: "Women's Major League Cricket",
    shortName: 'MLC W',
    gender: 'women',
    country: 'USA',
    format: 'T20',
    accent: '#a855f7',
    seasons: LEAGUE_YEARS,
  },
];

interface SeedTeam {
  team: string;
  short: string;
}

const LEAGUE_TEAMS: Record<string, SeedTeam[]> = {
  IPL: [
    { team: 'Kolkata Knight Riders', short: 'KKR' },
    { team: 'Sunrisers Hyderabad', short: 'SRH' },
    { team: 'Royal Challengers Bengaluru', short: 'RCB' },
    { team: 'Mumbai Indians', short: 'MI' },
    { team: 'Chennai Super Kings', short: 'CSK' },
    { team: 'Rajasthan Royals', short: 'RR' },
  ],
  WPL: [
    { team: 'Royal Challengers Bengaluru W', short: 'RCBW' },
    { team: 'Mumbai Indians W', short: 'MIW' },
    { team: 'Delhi Capitals W', short: 'DCW' },
    { team: 'UP Warriorz', short: 'UPW' },
    { team: 'Gujarat Giants W', short: 'GGW' },
  ],
  SA20: [
    { team: 'Sunrisers Eastern Cape', short: 'SEC' },
    { team: 'Durban Super Giants', short: 'DSG' },
    { team: 'MI Cape Town', short: 'MICT' },
    { team: 'Paarl Royals', short: 'PR' },
    { team: 'Joburg Super Kings', short: 'JSK' },
    { team: 'Pretoria Capitals', short: 'PC' },
  ],
  SA20W: [
    { team: 'Cape Town Women', short: 'CTW' },
    { team: 'Eastern Cape Women', short: 'ECW' },
    { team: 'Durban Women', short: 'DSGW' },
    { team: 'Joburg Women', short: 'JSKW' },
    { team: 'Paarl Women', short: 'PRW' },
    { team: 'Pretoria Women', short: 'PCW' },
  ],
  BBL: [
    { team: 'Brisbane Heat', short: 'BH' },
    { team: 'Sydney Sixers', short: 'SS' },
    { team: 'Perth Scorchers', short: 'PS' },
    { team: 'Adelaide Strikers', short: 'AS' },
    { team: 'Melbourne Stars', short: 'MS' },
    { team: 'Hobart Hurricanes', short: 'HH' },
  ],
  WBBL: [
    { team: 'Adelaide Strikers W', short: 'ASW' },
    { team: 'Brisbane Heat W', short: 'BHW' },
    { team: 'Perth Scorchers W', short: 'PSW' },
    { team: 'Sydney Sixers W', short: 'SSW' },
    { team: 'Melbourne Renegades W', short: 'MRW' },
    { team: 'Hobart Hurricanes W', short: 'HHW' },
  ],
  MLC: [
    { team: 'Washington Freedom', short: 'WSH' },
    { team: 'MI New York', short: 'MINY' },
    { team: 'San Francisco Unicorns', short: 'SFU' },
    { team: 'Texas Super Kings', short: 'TSK' },
    { team: 'Seattle Orcas', short: 'SEA' },
    { team: 'LA Knight Riders', short: 'LAKR' },
  ],
  WMLC: [
    { team: 'Washington Freedom W', short: 'WSHW' },
    { team: 'MI New York W', short: 'MINYW' },
    { team: 'Texas Super Kings W', short: 'TSKW' },
    { team: 'San Francisco Unicorns W', short: 'SFUW' },
    { team: 'Seattle Orcas W', short: 'SEAW' },
    { team: 'LA Knight Riders W', short: 'LAKRW' },
  ],
};

export interface SeedStandingRow {
  leagueCode: string;
  gender: 'men' | 'women';
  season: number;
  team: string;
  short: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  points: number;
  netRunRate: number;
  form: Array<'W' | 'L' | 'T'>;
  champion: boolean;
}

const SEASON_PATTERNS: Record<
  number,
  Array<{ w: number; l: number; t: number; nrr: number; form: Array<'W' | 'L' | 'T'> }>
> = {
  2024: [
    { w: 9, l: 4, t: 1, nrr: 1.428, form: ['W', 'W', 'W', 'T', 'W'] },
    { w: 8, l: 5, t: 1, nrr: 0.614, form: ['W', 'L', 'W', 'W', 'T'] },
    { w: 8, l: 6, t: 0, nrr: 0.289, form: ['W', 'W', 'L', 'W', 'L'] },
    { w: 7, l: 7, t: 0, nrr: 0.145, form: ['W', 'W', 'W', 'L', 'W'] },
    { w: 6, l: 8, t: 0, nrr: -0.342, form: ['L', 'W', 'L', 'L', 'W'] },
    { w: 3, l: 11, t: 0, nrr: -1.105, form: ['L', 'L', 'W', 'L', 'L'] },
  ],
  2025: [
    { w: 10, l: 4, t: 0, nrr: 1.182, form: ['W', 'W', 'L', 'W', 'W'] },
    { w: 9, l: 5, t: 0, nrr: 0.742, form: ['L', 'W', 'W', 'W', 'W'] },
    { w: 8, l: 6, t: 0, nrr: 0.412, form: ['W', 'L', 'W', 'W', 'L'] },
    { w: 7, l: 7, t: 0, nrr: -0.068, form: ['W', 'W', 'L', 'L', 'W'] },
    { w: 5, l: 9, t: 0, nrr: -0.495, form: ['L', 'L', 'W', 'L', 'W'] },
    { w: 3, l: 11, t: 0, nrr: -0.988, form: ['L', 'L', 'L', 'W', 'L'] },
  ],
  2026: [
    { w: 7, l: 2, t: 0, nrr: 1.094, form: ['W', 'W', 'W', 'L', 'W'] },
    { w: 6, l: 3, t: 0, nrr: 0.652, form: ['W', 'W', 'L', 'W', 'W'] },
    { w: 5, l: 4, t: 0, nrr: 0.215, form: ['L', 'W', 'W', 'L', 'W'] },
    { w: 4, l: 5, t: 0, nrr: -0.148, form: ['W', 'L', 'L', 'W', 'L'] },
    { w: 3, l: 6, t: 0, nrr: -0.521, form: ['L', 'W', 'L', 'L', 'L'] },
    { w: 2, l: 7, t: 0, nrr: -0.964, form: ['L', 'L', 'W', 'L', 'L'] },
  ],
};

// Rotate team ordering slightly per league & year so every season feels unique and authentic
function rotateOrder<T>(items: T[], offset: number): T[] {
  const n = items.length;
  const shift = ((offset % n) + n) % n;
  return [...items.slice(shift), ...items.slice(0, shift)];
}

export function buildSeedLeagueStandings(): SeedStandingRow[] {
  const rows: SeedStandingRow[] = [];

  LEAGUES.forEach((league, lIdx) => {
    const baseTeams = LEAGUE_TEAMS[league.code] || [];
    for (const season of LEAGUE_YEARS) {
      const yearShift = season === 2024 ? 0 : season === 2025 ? 2 : 1;
      const orderedTeams = rotateOrder(baseTeams, yearShift + (lIdx % 3));
      const pattern = SEASON_PATTERNS[season] || SEASON_PATTERNS[2026];

      orderedTeams.forEach((t, idx) => {
        const p = pattern[idx] || pattern[pattern.length - 1];
        // For 5-team leagues like WPL, trim total matches cleanly
        const scale = baseTeams.length === 5 && season !== 2026 ? 0.6 : 1;
        const w = Math.max(1, Math.round(p.w * scale));
        const l = Math.max(1, Math.round(p.l * scale));
        const tied = baseTeams.length === 5 ? 0 : p.t;
        const played = w + l + tied;
        const points = w * 2 + tied;
        // Deterministic tiny NRR offset per league
        const nrrJitter = ((lIdx % 5) - 2) * 0.04;
        const netRunRate = Number((p.nrr + nrrJitter).toFixed(3));

        rows.push({
          leagueCode: league.code,
          gender: league.gender,
          season,
          team: t.team,
          short: t.short,
          played,
          won: w,
          lost: l,
          tied,
          points,
          netRunRate,
          form: p.form,
          // Past completed seasons crown #1 team as Champion
          champion: season < 2026 && idx === 0,
        });
      });
    }
  });

  return rows;
}

export function getSeedLeagueFixtures(nowMs: number) {
  return [
    {
      id: 'lg-ipl-1',
      matchNumber: 1,
      title: 'Mumbai Indians vs Chennai Super Kings',
      shortTitle: 'MI vs CSK',
      teamA: 'Mumbai Indians',
      teamAShort: 'MI',
      teamB: 'Chennai Super Kings',
      teamBShort: 'CSK',
      venue: 'Wankhede Stadium, Mumbai',
      maxOvers: 20,
      leagueCode: 'IPL',
      series: 'IPL 2026',
      status: 'upcoming' as const,
      startTime: new Date(nowMs + 4 * 3_600_000).toISOString(),
    },
    {
      id: 'lg-ipl-2',
      matchNumber: 2,
      title: 'Royal Challengers Bengaluru vs Kolkata Knight Riders',
      shortTitle: 'RCB vs KKR',
      teamA: 'Royal Challengers Bengaluru',
      teamAShort: 'RCB',
      teamB: 'Kolkata Knight Riders',
      teamBShort: 'KKR',
      venue: 'M. Chinnaswamy Stadium, Bengaluru',
      maxOvers: 20,
      leagueCode: 'IPL',
      series: 'IPL 2026',
      status: 'completed' as const,
      startTime: new Date(nowMs - 2 * 86_400_000).toISOString(),
      teamAScore: '204/5 (20.0)',
      teamBScore: '189/8 (20.0)',
      teamARuns: 204,
      teamABalls: 120,
      teamBRuns: 189,
      teamBBalls: 120,
      winnerShort: 'RCB',
      resultText: 'RCB won by 15 runs',
      playerOfMatch: 'V. Kohli (79 off 45)',
    },
    {
      id: 'lg-wpl-1',
      matchNumber: 1,
      title: 'Mumbai Indians W vs Royal Challengers Bengaluru W',
      shortTitle: 'MIW vs RCBW',
      teamA: 'Mumbai Indians W',
      teamAShort: 'MIW',
      teamB: 'Royal Challengers Bengaluru W',
      teamBShort: 'RCBW',
      venue: 'Brabourne Stadium, Mumbai',
      maxOvers: 20,
      leagueCode: 'WPL',
      series: 'WPL 2026',
      status: 'upcoming' as const,
      startTime: new Date(nowMs + 9 * 3_600_000).toISOString(),
    },
    {
      id: 'lg-wpl-2',
      matchNumber: 2,
      title: 'Delhi Capitals W vs UP Warriorz',
      shortTitle: 'DCW vs UPW',
      teamA: 'Delhi Capitals W',
      teamAShort: 'DCW',
      teamB: 'UP Warriorz',
      teamBShort: 'UPW',
      venue: 'Arun Jaitley Stadium, Delhi',
      maxOvers: 20,
      leagueCode: 'WPL',
      series: 'WPL 2026',
      status: 'completed' as const,
      startTime: new Date(nowMs - 1 * 86_400_000).toISOString(),
      teamAScore: '162/4 (18.2)',
      teamBScore: '159/7 (20.0)',
      teamARuns: 162,
      teamABalls: 110,
      teamBRuns: 159,
      teamBBalls: 120,
      winnerShort: 'DCW',
      resultText: 'DCW won by 6 wickets',
      playerOfMatch: 'S. Verma (68 off 39)',
    },
    {
      id: 'lg-sa20-1',
      matchNumber: 1,
      title: 'MI Cape Town vs Sunrisers Eastern Cape',
      shortTitle: 'MICT vs SEC',
      teamA: 'MI Cape Town',
      teamAShort: 'MICT',
      teamB: 'Sunrisers Eastern Cape',
      teamBShort: 'SEC',
      venue: 'Newlands, Cape Town',
      maxOvers: 20,
      leagueCode: 'SA20',
      series: 'SA20 2026',
      status: 'completed' as const,
      startTime: new Date(nowMs - 3 * 86_400_000).toISOString(),
      teamAScore: '178/6 (20.0)',
      teamBScore: '161/8 (20.0)',
      teamARuns: 178,
      teamABalls: 120,
      teamBRuns: 161,
      teamBBalls: 120,
      winnerShort: 'MICT',
      resultText: 'MICT won by 17 runs',
      playerOfMatch: 'R. Rickelton (71 off 43)',
    },
    {
      id: 'lg-sa20w-1',
      matchNumber: 1,
      title: 'Cape Town Women vs Eastern Cape Women',
      shortTitle: 'CTW vs ECW',
      teamA: 'Cape Town Women',
      teamAShort: 'CTW',
      teamB: 'Eastern Cape Women',
      teamBShort: 'ECW',
      venue: 'St George Park, Gqeberha',
      maxOvers: 20,
      leagueCode: 'SA20W',
      series: "SA20 Women's 2026",
      status: 'upcoming' as const,
      startTime: new Date(nowMs + 1 * 86_400_000).toISOString(),
    },
    {
      id: 'lg-bbl-1',
      matchNumber: 1,
      title: 'Sydney Sixers vs Perth Scorchers',
      shortTitle: 'SS vs PS',
      teamA: 'Sydney Sixers',
      teamAShort: 'SS',
      teamB: 'Perth Scorchers',
      teamBShort: 'PS',
      venue: 'Sydney Cricket Ground, Sydney',
      maxOvers: 20,
      leagueCode: 'BBL',
      series: 'BBL 2026',
      status: 'completed' as const,
      startTime: new Date(nowMs - 2 * 86_400_000).toISOString(),
      teamAScore: '171/5 (19.1)',
      teamBScore: '168/7 (20.0)',
      teamARuns: 171,
      teamABalls: 115,
      teamBRuns: 168,
      teamBBalls: 120,
      winnerShort: 'SS',
      resultText: 'Sixers won by 5 wickets',
      playerOfMatch: 'J. Vince (64 off 41)',
    },
    {
      id: 'lg-wbbl-1',
      matchNumber: 1,
      title: 'Adelaide Strikers W vs Brisbane Heat W',
      shortTitle: 'ASW vs BHW',
      teamA: 'Adelaide Strikers W',
      teamAShort: 'ASW',
      teamB: 'Brisbane Heat W',
      teamBShort: 'BHW',
      venue: 'Adelaide Oval, Adelaide',
      maxOvers: 20,
      leagueCode: 'WBBL',
      series: 'WBBL 2026',
      status: 'upcoming' as const,
      startTime: new Date(nowMs + 2 * 86_400_000).toISOString(),
    },
    {
      id: 'lg-mlc-1',
      matchNumber: 1,
      title: 'Washington Freedom vs MI New York',
      shortTitle: 'WSH vs MINY',
      teamA: 'Washington Freedom',
      teamAShort: 'WSH',
      teamB: 'MI New York',
      teamBShort: 'MINY',
      venue: 'Grand Prairie Stadium, Texas',
      maxOvers: 20,
      leagueCode: 'MLC',
      series: 'MLC 2026',
      status: 'completed' as const,
      startTime: new Date(nowMs - 4 * 86_400_000).toISOString(),
      teamAScore: '193/4 (20.0)',
      teamBScore: '176/9 (20.0)',
      teamARuns: 193,
      teamABalls: 120,
      teamBRuns: 176,
      teamBBalls: 120,
      winnerShort: 'WSH',
      resultText: 'Freedom won by 17 runs',
      playerOfMatch: 'G. Maxwell (59 off 28)',
    },
    {
      id: 'lg-wmlc-1',
      matchNumber: 1,
      title: 'Washington Freedom W vs Texas Super Kings W',
      shortTitle: 'WSHW vs TSKW',
      teamA: 'Washington Freedom W',
      teamAShort: 'WSHW',
      teamB: 'Texas Super Kings W',
      teamBShort: 'TSKW',
      venue: 'Church Street Park, Morrisville',
      maxOvers: 20,
      leagueCode: 'WMLC',
      series: "MLC Women's 2026",
      status: 'upcoming' as const,
      startTime: new Date(nowMs + 3 * 86_400_000).toISOString(),
    },
  ];
}
