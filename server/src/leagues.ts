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

export const LEAGUE_YEARS = [2027, 2026, 2025, 2024, 2023];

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
    { team: 'Mumbai Indians', short: 'MI' },
    { team: 'Chennai Super Kings', short: 'CSK' },
    { team: 'Royal Challengers Bengaluru', short: 'RCB' },
    { team: 'Kolkata Knight Riders', short: 'KKR' },
    { team: 'Sunrisers Hyderabad', short: 'SRH' },
    { team: 'Rajasthan Royals', short: 'RR' },
    { team: 'Delhi Capitals', short: 'DC' },
    { team: 'Punjab Kings', short: 'PBKS' },
    { team: 'Gujarat Titans', short: 'GT' },
    { team: 'Lucknow Super Giants', short: 'LSG' },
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

// Official 10-team IPL standings (2023, 2024, 2025) + 2026 & pre-season 2027
const IPL_SEASONS: Record<number, Array<{
  short: string;
  team: string;
  w: number;
  l: number;
  t: number;
  nrr: number;
  form: Array<'W' | 'L' | 'T'>;
  champion?: boolean;
}>> = {
  2023: [
    { short: 'GT', team: 'Gujarat Titans', w: 10, l: 4, t: 0, nrr: 0.809, form: ['W', 'L', 'W', 'W', 'W'] },
    { short: 'CSK', team: 'Chennai Super Kings', w: 8, l: 5, t: 1, nrr: 0.652, form: ['W', 'W', 'L', 'W', 'W'], champion: true },
    { short: 'LSG', team: 'Lucknow Super Giants', w: 8, l: 5, t: 1, nrr: 0.284, form: ['L', 'W', 'W', 'W', 'L'] },
    { short: 'MI', team: 'Mumbai Indians', w: 8, l: 6, t: 0, nrr: -0.044, form: ['W', 'W', 'L', 'W', 'W'] },
    { short: 'RR', team: 'Rajasthan Royals', w: 7, l: 7, t: 0, nrr: 0.148, form: ['L', 'W', 'L', 'L', 'W'] },
    { short: 'RCB', team: 'Royal Challengers Bengaluru', w: 7, l: 7, t: 0, nrr: 0.135, form: ['W', 'L', 'W', 'W', 'L'] },
    { short: 'KKR', team: 'Kolkata Knight Riders', w: 6, l: 8, t: 0, nrr: -0.239, form: ['W', 'W', 'L', 'W', 'L'] },
    { short: 'PBKS', team: 'Punjab Kings', w: 6, l: 8, t: 0, nrr: -0.304, form: ['L', 'L', 'W', 'L', 'L'] },
    { short: 'DC', team: 'Delhi Capitals', w: 5, l: 9, t: 0, nrr: -0.808, form: ['W', 'L', 'L', 'W', 'L'] },
    { short: 'SRH', team: 'Sunrisers Hyderabad', w: 4, l: 10, t: 0, nrr: -0.590, form: ['L', 'L', 'L', 'L', 'L'] },
  ],
  2024: [
    { short: 'KKR', team: 'Kolkata Knight Riders', w: 9, l: 3, t: 2, nrr: 1.428, form: ['W', 'W', 'W', 'T', 'W'], champion: true },
    { short: 'SRH', team: 'Sunrisers Hyderabad', w: 8, l: 5, t: 1, nrr: 0.414, form: ['W', 'L', 'W', 'T', 'W'] },
    { short: 'RR', team: 'Rajasthan Royals', w: 8, l: 5, t: 1, nrr: 0.273, form: ['L', 'L', 'L', 'L', 'T'] },
    { short: 'RCB', team: 'Royal Challengers Bengaluru', w: 7, l: 7, t: 0, nrr: 0.459, form: ['W', 'W', 'W', 'W', 'W'] },
    { short: 'CSK', team: 'Chennai Super Kings', w: 7, l: 7, t: 0, nrr: 0.392, form: ['L', 'W', 'L', 'W', 'L'] },
    { short: 'DC', team: 'Delhi Capitals', w: 7, l: 7, t: 0, nrr: -0.377, form: ['W', 'L', 'W', 'L', 'W'] },
    { short: 'LSG', team: 'Lucknow Super Giants', w: 7, l: 7, t: 0, nrr: -0.667, form: ['L', 'L', 'L', 'W', 'L'] },
    { short: 'GT', team: 'Gujarat Titans', w: 5, l: 7, t: 2, nrr: -1.063, form: ['L', 'W', 'T', 'T', 'L'] },
    { short: 'PBKS', team: 'Punjab Kings', w: 5, l: 9, t: 0, nrr: -0.353, form: ['L', 'L', 'W', 'L', 'L'] },
    { short: 'MI', team: 'Mumbai Indians', w: 4, l: 10, t: 0, nrr: -0.318, form: ['L', 'W', 'L', 'L', 'L'] },
  ],
  2025: [
    { short: 'PBKS', team: 'Punjab Kings', w: 9, l: 4, t: 1, nrr: 0.372, form: ['W', 'W', 'W', 'L', 'W'] },
    { short: 'RCB', team: 'Royal Challengers Bengaluru', w: 9, l: 4, t: 1, nrr: 0.301, form: ['W', 'W', 'T', 'L', 'W'], champion: true },
    { short: 'GT', team: 'Gujarat Titans', w: 9, l: 5, t: 0, nrr: 0.254, form: ['W', 'W', 'W', 'L', 'L'] },
    { short: 'MI', team: 'Mumbai Indians', w: 8, l: 6, t: 0, nrr: 1.142, form: ['W', 'L', 'W', 'W', 'L'] },
    { short: 'DC', team: 'Delhi Capitals', w: 7, l: 6, t: 1, nrr: 0.011, form: ['L', 'T', 'L', 'L', 'W'] },
    { short: 'SRH', team: 'Sunrisers Hyderabad', w: 6, l: 7, t: 1, nrr: -0.241, form: ['L', 'T', 'W', 'W', 'W'] },
    { short: 'LSG', team: 'Lucknow Super Giants', w: 6, l: 8, t: 0, nrr: -0.376, form: ['L', 'L', 'L', 'W', 'L'] },
    { short: 'KKR', team: 'Kolkata Knight Riders', w: 5, l: 7, t: 2, nrr: -0.305, form: ['W', 'W', 'L', 'T', 'L'] },
    { short: 'RR', team: 'Rajasthan Royals', w: 4, l: 10, t: 0, nrr: -0.549, form: ['L', 'L', 'L', 'L', 'W'] },
    { short: 'CSK', team: 'Chennai Super Kings', w: 4, l: 10, t: 0, nrr: -0.647, form: ['L', 'W', 'L', 'L', 'W'] },
  ],
  2026: [
    { short: 'MI', team: 'Mumbai Indians', w: 9, l: 5, t: 0, nrr: 0.912, form: ['W', 'W', 'L', 'W', 'W'] },
    { short: 'RCB', team: 'Royal Challengers Bengaluru', w: 9, l: 5, t: 0, nrr: 0.684, form: ['W', 'L', 'W', 'W', 'W'] },
    { short: 'CSK', team: 'Chennai Super Kings', w: 8, l: 6, t: 0, nrr: 0.445, form: ['L', 'W', 'W', 'L', 'W'] },
    { short: 'KKR', team: 'Kolkata Knight Riders', w: 8, l: 6, t: 0, nrr: 0.318, form: ['W', 'W', 'L', 'W', 'L'] },
    { short: 'GT', team: 'Gujarat Titans', w: 7, l: 7, t: 0, nrr: 0.125, form: ['W', 'L', 'L', 'W', 'W'] },
    { short: 'SRH', team: 'Sunrisers Hyderabad', w: 7, l: 7, t: 0, nrr: -0.088, form: ['L', 'W', 'W', 'L', 'L'] },
    { short: 'DC', team: 'Delhi Capitals', w: 6, l: 8, t: 0, nrr: -0.241, form: ['W', 'L', 'L', 'W', 'L'] },
    { short: 'RR', team: 'Rajasthan Royals', w: 6, l: 8, t: 0, nrr: -0.312, form: ['L', 'W', 'L', 'L', 'W'] },
    { short: 'PBKS', team: 'Punjab Kings', w: 5, l: 9, t: 0, nrr: -0.584, form: ['L', 'L', 'W', 'L', 'L'] },
    { short: 'LSG', team: 'Lucknow Super Giants', w: 5, l: 9, t: 0, nrr: -0.715, form: ['L', 'L', 'L', 'W', 'L'] },
  ],
  2027: [
    { short: 'CSK', team: 'Chennai Super Kings', w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { short: 'DC', team: 'Delhi Capitals', w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { short: 'GT', team: 'Gujarat Titans', w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { short: 'KKR', team: 'Kolkata Knight Riders', w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { short: 'LSG', team: 'Lucknow Super Giants', w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { short: 'MI', team: 'Mumbai Indians', w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { short: 'PBKS', team: 'Punjab Kings', w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { short: 'RR', team: 'Rajasthan Royals', w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { short: 'RCB', team: 'Royal Challengers Bengaluru', w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { short: 'SRH', team: 'Sunrisers Hyderabad', w: 0, l: 0, t: 0, nrr: 0, form: [] },
  ],
};

const SEASON_PATTERNS: Record<
  number,
  Array<{ w: number; l: number; t: number; nrr: number; form: Array<'W' | 'L' | 'T'> }>
> = {
  2023: [
    { w: 9, l: 4, t: 1, nrr: 1.124, form: ['W', 'W', 'L', 'W', 'W'] },
    { w: 8, l: 5, t: 1, nrr: 0.582, form: ['W', 'L', 'W', 'T', 'W'] },
    { w: 8, l: 6, t: 0, nrr: 0.245, form: ['W', 'W', 'L', 'W', 'L'] },
    { w: 7, l: 7, t: 0, nrr: 0.085, form: ['L', 'W', 'W', 'L', 'W'] },
    { w: 5, l: 9, t: 0, nrr: -0.412, form: ['L', 'L', 'W', 'L', 'L'] },
    { w: 4, l: 10, t: 0, nrr: -0.945, form: ['L', 'W', 'L', 'L', 'L'] },
  ],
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
  2027: [
    { w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { w: 0, l: 0, t: 0, nrr: 0, form: [] },
    { w: 0, l: 0, t: 0, nrr: 0, form: [] },
  ],
};

function rotateOrder<T>(items: T[], offset: number): T[] {
  const n = items.length;
  const shift = ((offset % n) + n) % n;
  return [...items.slice(shift), ...items.slice(0, shift)];
}

export function buildSeedLeagueStandings(): SeedStandingRow[] {
  const rows: SeedStandingRow[] = [];

  LEAGUES.forEach((league, lIdx) => {
    if (league.code === 'IPL') {
      for (const season of LEAGUE_YEARS) {
        const list = IPL_SEASONS[season] || [];
        for (const row of list) {
          rows.push({
            leagueCode: 'IPL',
            gender: 'men',
            season,
            team: row.team,
            short: row.short,
            played: row.w + row.l + row.t,
            won: row.w,
            lost: row.l,
            tied: row.t,
            points: row.w * 2 + row.t,
            netRunRate: row.nrr,
            form: row.form,
            champion: Boolean(row.champion),
          });
        }
      }
      return;
    }

    const baseTeams = LEAGUE_TEAMS[league.code] || [];
    for (const season of LEAGUE_YEARS) {
      const yearShift =
        season === 2023 ? 3 : season === 2024 ? 0 : season === 2025 ? 2 : season === 2026 ? 1 : 0;
      const orderedTeams = rotateOrder(baseTeams, yearShift + (lIdx % 3));
      const pattern = SEASON_PATTERNS[season] || SEASON_PATTERNS[2026];

      orderedTeams.forEach((t, idx) => {
        const p = pattern[idx] || pattern[pattern.length - 1];
        const scale = baseTeams.length === 5 && season !== 2026 && season !== 2027 ? 0.6 : 1;
        const w = season === 2027 ? 0 : Math.max(1, Math.round(p.w * scale));
        const l = season === 2027 ? 0 : Math.max(1, Math.round(p.l * scale));
        const tied = baseTeams.length === 5 || season === 2027 ? 0 : p.t;
        const played = w + l + tied;
        const points = w * 2 + tied;
        const nrrJitter = season === 2027 ? 0 : ((lIdx % 5) - 2) * 0.04;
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
      id: 'lg-ipl-3',
      matchNumber: 3,
      title: 'Gujarat Titans vs Punjab Kings',
      shortTitle: 'GT vs PBKS',
      teamA: 'Gujarat Titans',
      teamAShort: 'GT',
      teamB: 'Punjab Kings',
      teamBShort: 'PBKS',
      venue: 'Narendra Modi Stadium, Ahmedabad',
      maxOvers: 20,
      leagueCode: 'IPL',
      series: 'IPL 2026',
      status: 'upcoming' as const,
      startTime: new Date(nowMs + 1 * 86_400_000).toISOString(),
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
