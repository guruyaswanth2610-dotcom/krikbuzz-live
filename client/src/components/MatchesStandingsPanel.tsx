import { Calendar, CheckCircle2, Flame, MapPin, Radio, Trophy } from 'lucide-react';
import { useState } from 'react';
import type { MatchInfo, StandingRow, TeamRankingRow } from '../types';

interface Props {
  matches: MatchInfo[];
  standings: StandingRow[];
  rankings: TeamRankingRow[];
  tournament: string;
  loading: boolean;
  onSelectLiveMatch: () => void;
}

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
  standings,
  rankings,
  tournament,
  loading,
  onSelectLiveMatch,
}: Props) {
  const [filter, setFilter] = useState<MatchFilter>('all');

  const filteredMatches = matches.filter((m) => {
    if (filter === 'all') return true;
    if (filter === 'live') return m.status === 'live' || m.status === 'innings_break';
    return m.status === filter;
  });

  if (loading) {
    return (
      <div className="loading-state" role="status">
        <div className="spinner" />
        <p>Loading tournament schedule & points table…</p>
      </div>
    );
  }

  return (
    <div className="tournament-view">
      {/* Tournament header */}
      <section className="tournament-banner">
        <div>
          <span className="summary-badge">
            <Trophy size={13} /> {tournament}
          </span>
          <h2>Matches, Standings & Team Rankings</h2>
          <p className="muted-sm">
            Top 4 teams qualify for the playoffs. Ranked by Points (2 for win, 1 for tie) then Net Run Rate (NRR).
          </p>
        </div>
      </section>

      <div className="tournament-grid">
        {/* Fixtures column */}
        <section className="panel" aria-label="Tournament matches">
          <div className="panel-body">
            <div className="fixtures-header">
              <h3>Matches</h3>
              <div className="filter-pills" role="tablist" aria-label="Filter matches">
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
              <div className="empty-state sm">No matches in this filter.</div>
            ) : (
              <div className="fixture-list">
                {filteredMatches.map((m) => {
                  const isLive =
                    m.status === 'live' || m.status === 'innings_break';
                  const isCompleted = m.status === 'completed';

                  return (
                    <article
                      key={m.id}
                      className={`fixture-card ${isLive ? 'fixture-live' : ''}`}
                    >
                      <div className="fixture-top">
                        <span className="fixture-num">
                          Match {m.matchNumber ?? '•'} • T20 ({m.maxOvers} ov)
                        </span>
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
                            <span className="team-badge">{m.teamAShort}</span>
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
                            <span className="team-badge">{m.teamBShort}</span>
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
                            onClick={onSelectLiveMatch}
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
                <h3>Points Table</h3>
                <span className="open-badge">TOP 4 QUALIFY</span>
              </div>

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
                    {standings.map((row) => (
                      <tr
                        key={row.short}
                        className={`${row.qualified ? 'row-qual' : ''} ${
                          row.rank === 4 ? 'playoff-cutoff' : ''
                        }`}
                      >
                        <td className="num strong">{row.rank}</td>
                        <td>
                          <div className="standing-team">
                            <span className="team-badge sm">{row.short}</span>
                            <span className="tbl-name">{row.team}</span>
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
                <h3>T20 Team Rankings</h3>
              </div>
              <ol className="ranking-list">
                {rankings.map((t) => (
                  <li key={t.short} className="ranking-row">
                    <span className={`lb-rank rank-${t.rank}`}>#{t.rank}</span>
                    <div className="ranking-info">
                      <div className="ranking-top">
                        <span className="lb-name">{t.team}</span>
                        <span className="rating-pill">
                          {t.rating} RTG
                        </span>
                      </div>
                      <div className="rating-track" aria-hidden="true">
                        <div
                          className="rating-fill"
                          style={{
                            width: `${Math.max(15, Math.min(100, ((t.rating - 60) / 80) * 100))}%`,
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
