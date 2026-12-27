import { Calendar, CheckCircle2, MapPin, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api';
import type { LeagueInfo, MatchInfo, StandingRow } from '../types';
import { LeagueLogo } from './LeagueLogo';
import { TeamLogo } from './TeamLogo';

type GenderFilter = 'all' | 'men' | 'women';

function formatMatchTime(iso?: string | null): string {
  if (!iso) return 'TBD';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'TBD';
  return d.toLocaleString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function LeaguesPanel() {
  const [leagues, setLeagues] = useState<LeagueInfo[]>([]);
  const [years, setYears] = useState<number[]>([2026, 2025, 2024]);
  const [gender, setGender] = useState<GenderFilter>('all');
  const [selectedCode, setSelectedCode] = useState<string>('IPL');
  const [selectedYear, setSelectedYear] = useState<number>(2026);

  const [standings, setStandings] = useState<StandingRow[]>([]);
  const [matches, setMatches] = useState<MatchInfo[]>([]);
  const [champion, setChampion] = useState<string | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [loadingTable, setLoadingTable] = useState(false);

  // Load league catalog once
  useEffect(() => {
    api
      .getLeagues()
      .then((res) => {
        setLeagues(res.leagues);
        setYears(res.years);
        if (res.years.length > 0) setSelectedYear(res.years[0]);
      })
      .finally(() => setLoadingCatalog(false));
  }, []);

  // Load standings + fixtures whenever selected league or year changes
  useEffect(() => {
    if (!selectedCode) return;
    setLoadingTable(true);
    api
      .getLeagueStandings(selectedCode, selectedYear)
      .then((res) => {
        setStandings(res.standings);
        setChampion(res.champion);
        setMatches(res.matches);
      })
      .finally(() => setLoadingTable(false));
  }, [selectedCode, selectedYear]);

  const visibleLeagues = leagues.filter((l) =>
    gender === 'all' ? true : l.gender === gender,
  );
  const activeLeague = leagues.find((l) => l.code === selectedCode) || null;

  if (loadingCatalog) {
    return (
      <div className="loading-state" role="status">
        <div className="spinner" />
        <p>Loading IPL, SA20, BBL, MLC (Men & Women)…</p>
      </div>
    );
  }

  return (
    <div className="leagues-view">
      {/* Header Banner */}
      <section className="tournament-banner">
        <div className="banner-flex">
          <div>
            <span className="summary-badge">
              <Trophy size={13} /> Global Franchise T20 Leagues
            </span>
            <h2>IPL • SA20 • BBL • MLC (Men & Women)</h2>
            <p className="muted-sm">
              Pick any league and season year (2024–2026) to explore points tables, champions, NRR, form & fixtures with team logos.
            </p>
          </div>

          <div className="series-switcher" role="tablist" aria-label="Filter leagues by gender">
            <button
              type="button"
              role="tab"
              aria-selected={gender === 'all'}
              className={gender === 'all' ? 'active' : ''}
              onClick={() => setGender('all')}
            >
              All ({leagues.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={gender === 'men'}
              className={gender === 'men' ? 'active' : ''}
              onClick={() => setGender('men')}
            >
              Men
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={gender === 'women'}
              className={gender === 'women' ? 'active' : ''}
              onClick={() => setGender('women')}
            >
              Women
            </button>
          </div>
        </div>
      </section>

      {/* League Logo Selector Cards */}
      <div className="league-grid" role="tablist" aria-label="Select cricket league">
        {visibleLeagues.map((lg) => {
          const isActive = lg.code === selectedCode;
          return (
            <button
              key={lg.code}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`league-card ${isActive ? 'active' : ''} ${
                lg.gender === 'women' ? 'is-women' : ''
              }`}
              onClick={() => setSelectedCode(lg.code)}
              style={
                isActive
                  ? { borderColor: lg.accent, boxShadow: `0 0 0 1px ${lg.accent}55` }
                  : undefined
              }
            >
              <LeagueLogo code={lg.code} size="md" />
              <div className="league-card-info">
                <div className="league-card-top">
                  <strong>{lg.shortName}</strong>
                  <span
                    className={`gender-pill ${
                      lg.gender === 'women' ? 'gp-women' : 'gp-men'
                    }`}
                  >
                    {lg.gender === 'women' ? 'W' : 'M'}
                  </span>
                </div>
                <span className="league-card-name">{lg.name}</span>
                <span className="league-card-country">{lg.country}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected League Standings & Year Switcher */}
      <div className="tournament-grid">
        <section className="panel" aria-label="Year-wise league points table">
          <div className="panel-body">
            <div className="league-table-head">
              <div className="league-active-title">
                {activeLeague && <LeagueLogo code={activeLeague.code} size="sm" />}
                <div>
                  <h3>
                    {activeLeague?.name || selectedCode} — {selectedYear}
                  </h3>
                  <p className="muted-sm">
                    {activeLeague?.country} • {activeLeague?.gender === 'women' ? "Women's" : "Men's"} T20 • Top 4 qualify
                  </p>
                </div>
              </div>

              <div className="year-pills" role="tablist" aria-label="Select season year">
                {years.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    role="tab"
                    aria-selected={selectedYear === yr}
                    className={`year-pill ${selectedYear === yr ? 'active' : ''}`}
                    onClick={() => setSelectedYear(yr)}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            {champion && (
              <div className="champion-banner" role="status">
                <Trophy size={15} />
                <span>
                  <strong>{selectedYear} Champion:</strong> {champion}
                </span>
              </div>
            )}

            {loadingTable ? (
              <div className="empty-state sm">Loading {selectedYear} standings…</div>
            ) : (
              <div className="table-scroll">
                <table className="stats-table standings-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Team</th>
                      <th className="num">P</th>
                      <th className="num">W</th>
                      <th className="num">L</th>
                      <th className="num">T</th>
                      <th className="num">NRR</th>
                      <th className="num">PTS</th>
                      <th>Form</th>
                    </tr>
                  </thead>
                  <tbody>
                    {standings.map((row) => (
                      <tr
                        key={row.short}
                        className={`${row.qualified ? 'row-qual' : ''} ${
                          row.rank === 4 ? 'playoff-cutoff' : ''
                        } ${row.champion ? 'row-champion' : ''}`}
                      >
                        <td className="num strong">{row.rank}</td>
                        <td>
                          <div className="standing-team">
                            <TeamLogo short={row.short} name={row.team} size="sm" />
                            <span className="tbl-name">
                              {row.team}
                              {row.champion && (
                                <span className="champ-tag" title="Season Champion">
                                  🏆
                                </span>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="num">{row.played}</td>
                        <td className="num">{row.won}</td>
                        <td className="num">{row.lost}</td>
                        <td className="num">{row.tied}</td>
                        <td
                          className={`num ${
                            row.netRunRate > 0
                              ? 'nrr-pos'
                              : row.netRunRate < 0
                                ? 'nrr-neg'
                                : ''
                          }`}
                        >
                          {row.netRunRate >= 0
                            ? `+${row.netRunRate.toFixed(3)}`
                            : row.netRunRate.toFixed(3)}
                        </td>
                        <td className="num pts-cell">{row.points}</td>
                        <td>
                          <div className="form-badges">
                            {row.form.map((f, idx) => (
                              <span
                                key={idx}
                                className={`form-dot form-${f.toLowerCase()}`}
                                title={f === 'W' ? 'Win' : f === 'L' ? 'Loss' : 'Tie'}
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* League Fixtures */}
        <section className="panel" aria-label="League fixtures">
          <div className="panel-body">
            <div className="fixtures-header">
              <h3>{activeLeague?.shortName || selectedCode} Matches</h3>
              <span className="open-badge">2026 SEASON</span>
            </div>

            {matches.length === 0 ? (
              <div className="empty-state sm">No fixtures scheduled yet for this league.</div>
            ) : (
              <div className="fixture-list">
                {matches.map((m) => {
                  const isCompleted = m.status === 'completed';
                  return (
                    <article key={m.id} className="fixture-card">
                      <div className="fixture-top">
                        <div className="fixture-top-left">
                          <span className="format-badge fmt-t20">T20</span>
                          <span className="fixture-num">{m.series}</span>
                        </div>
                        {isCompleted ? (
                          <span className="status-pill status-done">
                            <CheckCircle2 size={11} /> RESULT
                          </span>
                        ) : (
                          <span className="status-pill status-upcoming">
                            <Calendar size={11} /> UPCOMING
                          </span>
                        )}
                      </div>

                      <div className="fixture-teams">
                        <div className="fixture-team-row">
                          <span
                            className={`fixture-team-name ${
                              isCompleted && m.winnerShort === m.teamAShort
                                ? 'winner'
                                : ''
                            }`}
                          >
                            <TeamLogo short={m.teamAShort} name={m.teamA} size="sm" />
                            {m.teamA}
                          </span>
                          <span className="fixture-score">{m.teamAScore ?? '—'}</span>
                        </div>

                        <div className="fixture-team-row">
                          <span
                            className={`fixture-team-name ${
                              isCompleted && m.winnerShort === m.teamBShort
                                ? 'winner'
                                : ''
                            }`}
                          >
                            <TeamLogo short={m.teamBShort} name={m.teamB} size="sm" />
                            {m.teamB}
                          </span>
                          <span className="fixture-score">{m.teamBScore ?? '—'}</span>
                        </div>
                      </div>

                      <div className="fixture-foot">
                        <span className="fixture-venue">
                          <MapPin size={12} /> {m.venue}
                        </span>
                        {isCompleted ? (
                          <div className="fixture-result-wrap">
                            <span className="fixture-result">{m.resultText}</span>
                            {m.playerOfMatch && (
                              <span className="fixture-potm">
                                POTM: {m.playerOfMatch}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="fixture-time">
                            {formatMatchTime(m.startTime)}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
