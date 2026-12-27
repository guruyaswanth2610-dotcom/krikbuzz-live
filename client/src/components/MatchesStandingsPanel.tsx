import { Calendar, CheckCircle2, Flame, Globe2, MapPin, Radio, Trophy } from 'lucide-react';
import { useState } from 'react';
import type { MatchInfo, StandingRow, TeamRankingRow } from '../types';
import { SeasonDropdown } from './SeasonDropdown';
import { TeamFlag } from './TeamFlag';
import { TeamLogo } from './TeamLogo';

interface IplBundle {
  tournament: string;
  year: number;
  availableYears: number[];
  champion: string | null;
  standings: StandingRow[];
  rankings: TeamRankingRow[];
}

interface IccBundle {
  tournament: string;
  standings: StandingRow[];
  rankings: TeamRankingRow[];
}

interface Props {
  matches: MatchInfo[];
  ipl: IplBundle;
  icc: IccBundle;
  loading: boolean;
  onChangeIplYear: (year: number) => void;
  onSelectLiveMatch: (matchId: string) => void;
}

type CategoryFilter = 'all' | 'ipl' | 'icc';
type MatchFilter = 'all' | 'live' | 'upcoming' | 'completed';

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

export function MatchesStandingsPanel({
  matches,
  ipl,
  icc,
  loading,
  onChangeIplYear,
  onSelectLiveMatch,
}: Props) {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [filter, setFilter] = useState<MatchFilter>('all');
  const [tableTab, setTableTab] = useState<'ipl' | 'icc'>('ipl');

  const handleCategoryChange = (next: CategoryFilter) => {
    setCategory(next);
    if (next === 'ipl' || next === 'icc') {
      setTableTab(next);
    }
  };

  const filteredMatches = matches.filter((m) => {
    const isIpl = m.leagueCode === 'IPL';
    const isIcc = m.category === 'icc';
    if (category === 'ipl' && !isIpl) return false;
    if (category === 'icc' && !isIcc) return false;
    if (filter === 'all') return true;
    if (filter === 'live') return m.status === 'live' || m.status === 'innings_break';
    return m.status === filter;
  });

  const activeTable = tableTab === 'icc' ? icc : ipl;
  const iccCount = matches.filter((m) => m.category === 'icc').length;
  const iplCount = matches.filter((m) => m.leagueCode === 'IPL').length;

  if (loading) {
    return (
      <div className="loading-state" role="status">
        <div className="spinner" />
        <p>Loading IPL, ICC fixtures, standings & rankings…</p>
      </div>
    );
  }

  return (
    <div className="tournament-view">
      {/* Banner + Series switcher */}
      <section className="tournament-banner">
        <div className="banner-flex">
          <div>
            <span className="summary-badge">
              <Trophy size={13} /> IPL & ICC International
            </span>
            <h2>Matches, Points Table & Team Rankings</h2>
            <p className="muted-sm">
              Track live cricket, ICC international fixtures (with country flags), and the full 10-team IPL points table across seasons 2023–2027.
            </p>
          </div>

          <div className="series-switcher" role="tablist" aria-label="Series filter">
            <button
              type="button"
              role="tab"
              aria-selected={category === 'all'}
              className={category === 'all' ? 'active' : ''}
              onClick={() => handleCategoryChange('all')}
            >
              All ({matches.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={category === 'ipl'}
              className={category === 'ipl' ? 'active' : ''}
              onClick={() => handleCategoryChange('ipl')}
            >
              <Trophy size={13} /> IPL ({iplCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={category === 'icc'}
              className={category === 'icc' ? 'active' : ''}
              onClick={() => handleCategoryChange('icc')}
            >
              <Globe2 size={13} /> ICC ({iccCount})
            </button>
          </div>
        </div>
      </section>

      <div className="tournament-grid">
        {/* Fixtures column */}
        <section className="panel" aria-label="Matches list">
          <div className="panel-body">
            <div className="fixtures-header">
              <h3>
                {category === 'icc'
                  ? 'ICC International Matches'
                  : category === 'ipl'
                    ? 'IPL Matches'
                    : 'All Matches'}
              </h3>
              <div className="filter-pills" role="tablist" aria-label="Filter matches by status">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'live', label: 'Live' },
                    { id: 'upcoming', label: 'Upcoming' },
                    { id: 'completed', label: 'Completed' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === f.id}
                    className={`filter-pill ${filter === f.id ? 'active' : ''}`}
                    onClick={() => setFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredMatches.length === 0 ? (
              <div className="empty-state sm">No matches match this filter.</div>
            ) : (
              <div className="fixture-list">
                {filteredMatches.map((m) => {
                  const isLive =
                    m.status === 'live' || m.status === 'innings_break';
                  const isCompleted = m.status === 'completed';
                  const isIcc = m.category === 'icc';

                  return (
                    <article
                      key={m.id}
                      className={`fixture-card ${isLive ? 'fixture-live' : ''} ${
                        isIcc ? 'fixture-icc' : ''
                      }`}
                    >
                      <div className="fixture-top">
                        <div className="fixture-top-left">
                          <span
                            className={`format-badge ${
                              m.format === 'TEST'
                                ? 'fmt-test'
                                : m.format === 'ODI'
                                  ? 'fmt-odi'
                                  : isIcc
                                    ? 'fmt-t20i'
                                    : 'fmt-t20'
                            }`}
                          >
                            {m.format || 'T20'}
                          </span>
                          <span className="fixture-num">
                            {m.series || m.leagueCode || (isIcc ? 'ICC' : 'T20')}
                          </span>
                        </div>
                        {isLive ? (
                          <span className="status-pill status-live">
                            <Radio size={11} className="pulse-icon" /> LIVE
                          </span>
                        ) : isCompleted ? (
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
                            <TeamFlag
                              code={m.teamAFlag}
                              fallbackShort={m.teamAShort}
                              label={m.teamA}
                            />
                            {m.teamA}
                          </span>
                          <span className="fixture-score">
                            {isLive && m.scorecard
                              ? m.scorecard.innings[0]
                                ? `${m.scorecard.innings[0].runs}/${m.scorecard.innings[0].wickets} (${m.scorecard.innings[0].overs})`
                                : 'Live'
                              : m.teamAScore ?? '—'}
                          </span>
                        </div>

                        <div className="fixture-team-row">
                          <span
                            className={`fixture-team-name ${
                              isCompleted && m.winnerShort === m.teamBShort
                                ? 'winner'
                                : ''
                            }`}
                          >
                            <TeamFlag
                              code={m.teamBFlag}
                              fallbackShort={m.teamBShort}
                              label={m.teamB}
                            />
                            {m.teamB}
                          </span>
                          <span className="fixture-score">
                            {isLive && m.scorecard
                              ? m.scorecard.innings[1]
                                ? `${m.scorecard.innings[1].runs}/${m.scorecard.innings[1].wickets} (${m.scorecard.innings[1].overs})`
                                : 'Yet to bat'
                              : m.teamBScore ?? '—'}
                          </span>
                        </div>
                      </div>

                      <div className="fixture-foot">
                        <span className="fixture-venue">
                          <MapPin size={12} /> {m.venue}
                        </span>
                        {isLive ? (
                          <button
                            type="button"
                            className="primary-btn sm"
                            onClick={() => onSelectLiveMatch(m.id)}
                          >
                            Watch Live
                          </button>
                        ) : isCompleted ? (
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

        {/* Points Table & Team Rankings column */}
        <div className="standings-col">
          <section className="panel" aria-label="Tournament points table">
            <div className="panel-body">
              <div className="fixtures-header">
                <div className="pts-head-left">
                  <h3>Points Table</h3>
                  {tableTab === 'ipl' && (
                    <SeasonDropdown
                      label="Season"
                      years={ipl.availableYears}
                      value={ipl.year}
                      onChange={onChangeIplYear}
                    />
                  )}
                </div>

                <div className="filter-pills" role="tablist" aria-label="Switch standings table">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tableTab === 'ipl'}
                    className={`filter-pill ${tableTab === 'ipl' ? 'active' : ''}`}
                    onClick={() => setTableTab('ipl')}
                  >
                    <Trophy size={11} /> IPL
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tableTab === 'icc'}
                    className={`filter-pill ${tableTab === 'icc' ? 'active' : ''}`}
                    onClick={() => setTableTab('icc')}
                  >
                    <Globe2 size={11} /> ICC
                  </button>
                </div>
              </div>

              <p className="muted-sm">
                {activeTable.tournament}
                {tableTab === 'ipl' ? ' • All 10 teams • Top 4 qualify' : ' • Top 4 highlighted'}
              </p>

              {tableTab === 'ipl' && ipl.champion && (
                <div className="champion-banner" role="status">
                  <Trophy size={15} />
                  <span>
                    <strong>IPL {ipl.year} Champion:</strong> {ipl.champion}
                  </span>
                </div>
              )}

              {tableTab === 'ipl' && ipl.year === 2027 && (
                <div className="muted-box">
                  Season 2027 hasn&apos;t started yet — all 10 IPL teams are ready at 0 points.
                </div>
              )}

              <div className="table-scroll">
                <table className="stats-table standings-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Team</th>
                      <th className="num">P</th>
                      <th className="num">W</th>
                      <th className="num">L</th>
                      <th className="num">NRR</th>
                      <th className="num">PTS</th>
                      <th>Form</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeTable.standings.map((row) => (
                      <tr
                        key={row.short}
                        className={`${row.qualified ? 'row-qual' : ''} ${
                          row.rank === 4 ? 'playoff-cutoff' : ''
                        } ${row.champion ? 'row-champion' : ''}`}
                      >
                        <td className="num strong">{row.rank}</td>
                        <td>
                          <div className="standing-team">
                            {tableTab === 'icc' ? (
                              <TeamFlag
                                code={row.flag}
                                fallbackShort={row.short}
                                size="sm"
                                label={row.team}
                              />
                            ) : (
                              <TeamLogo short={row.short} name={row.team} size="sm" />
                            )}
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
                            {row.form.length === 0 ? (
                              <span className="muted-sm">—</span>
                            ) : (
                              row.form.map((f, idx) => (
                                <span
                                  key={idx}
                                  className={`form-dot form-${f.toLowerCase()}`}
                                  title={
                                    f === 'W' ? 'Win' : f === 'L' ? 'Loss' : 'Tie'
                                  }
                                >
                                  {f}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section className="panel" aria-label="Team rankings">
            <div className="panel-body">
              <div className="section-title-row">
                <Flame size={16} className="gold-icon" />
                <h3>
                  {tableTab === 'icc' ? 'ICC Team Rankings' : `IPL ${ipl.year} Power Rankings`}
                </h3>
              </div>
              <ol className="ranking-list">
                {activeTable.rankings.map((t) => (
                  <li key={t.short} className="ranking-row">
                    <span className={`lb-rank rank-${t.rank}`}>#{t.rank}</span>
                    {tableTab === 'icc' ? (
                      <TeamFlag code={t.flag} fallbackShort={t.short} label={t.team} />
                    ) : (
                      <TeamLogo short={t.short} name={t.team} />
                    )}
                    <div className="ranking-info">
                      <div className="ranking-top">
                        <span className="lb-name">{t.team}</span>
                        <span className="rating-pill">{t.rating} RTG</span>
                      </div>
                      <div className="rating-track" aria-hidden="true">
                        <div
                          className="rating-fill"
                          style={{
                            width: `${Math.max(
                              15,
                              Math.min(100, ((t.rating - 60) / 80) * 100),
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="lb-sub">
                        Win {t.winPct}% • Avg {t.avgScore || '—'} runs • NRR{' '}
                        {t.netRunRate >= 0
                          ? `+${t.netRunRate.toFixed(3)}`
                          : t.netRunRate.toFixed(3)}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
