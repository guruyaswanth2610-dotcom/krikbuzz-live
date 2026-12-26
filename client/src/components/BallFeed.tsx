import { Layers, List, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { BallRecord, InningsSummary, Scorecard } from '../types';
import { outcomeClass, outcomeLabel } from './Scoreboard';

interface Props {
  balls: BallRecord[];
  summaries: InningsSummary[];
  scorecard: Scorecard;
}

type FeedFilter = 'all' | 'boundaries' | 'wickets' | 'extras';
type ViewMode = 'overs' | 'stream';

export function BallFeed({ balls, summaries, scorecard }: Props) {
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('overs');

  const ordered = [...balls].sort((a, b) => b.seq - a.seq);

  const filtered = ordered.filter((b) => {
    if (filter === 'boundaries') return b.runsBat === 4 || b.runsBat === 6;
    if (filter === 'wickets') return b.isWicket;
    if (filter === 'extras') return b.extraType !== 'none';
    return true;
  });

  // Group deliveries by (innings, over) newest first
  const groupedOvers: Array<{
    key: string;
    innings: 1 | 2;
    over: number;
    balls: BallRecord[];
    runs: number;
    wickets: number;
    bowler: string;
    teamShort: string;
    overSummaryBalls: string[];
    complete: boolean;
  }> = [];

  const groupMap = new Map<string, (typeof groupedOvers)[number]>();
  for (const ball of filtered) {
    const key = `${ball.innings}-${ball.over}`;
    let group = groupMap.get(key);
    if (!group) {
      const innCard = scorecard.innings.find((i) => i.innings === ball.innings);
      const ovSum = innCard?.overSummaries.find((o) => o.over === ball.over);
      group = {
        key,
        innings: ball.innings,
        over: ball.over,
        balls: [],
        runs: ovSum?.runs ?? 0,
        wickets: ovSum?.wickets ?? 0,
        bowler: ball.bowler,
        teamShort: innCard?.battingTeamShort ?? scorecard.battingTeamShort,
        overSummaryBalls: ovSum?.balls ?? [],
        complete: ovSum?.complete ?? false,
      };
      groupMap.set(key, group);
      groupedOvers.push(group);
    }
    group.balls.push(ball);
  }

  const counts = {
    all: ordered.length,
    boundaries: ordered.filter((b) => b.runsBat === 4 || b.runsBat === 6).length,
    wickets: ordered.filter((b) => b.isWicket).length,
    extras: ordered.filter((b) => b.extraType !== 'none').length,
  };

  return (
    <div className="panel-body">
      {summaries.length > 0 && (
        <div className="summaries-wrap" aria-label="AI innings summaries">
          {[...summaries].reverse().map((s) => (
            <article key={`${s.cycle}-${s.innings}`} className="summary-card">
              <div className="summary-header">
                <span className="summary-badge">
                  <Sparkles size={13} /> AI Innings {s.innings} Summary
                </span>
                <span className="summary-score">
                  {s.team} {s.totalRuns}/{s.wickets} ({s.overs})
                </span>
              </div>
              <p className="summary-text">{s.summary}</p>
              <ul className="summary-highlights">
                {s.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      {/* Commentary filters + Over-by-over / Stream toggle */}
      {ordered.length > 0 && (
        <div className="feed-toolbar">
          <div className="filter-pills" role="group" aria-label="Filter commentary">
            {(
              [
                { id: 'all', label: `All (${counts.all})` },
                { id: 'boundaries', label: `4/6 (${counts.boundaries})` },
                { id: 'wickets', label: `W (${counts.wickets})` },
                { id: 'extras', label: `Ex (${counts.extras})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                className={`filter-pill ${filter === f.id ? 'active' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="view-toggle" role="group" aria-label="Commentary layout">
            <button
              type="button"
              className={viewMode === 'overs' ? 'active' : ''}
              onClick={() => setViewMode('overs')}
              title="Over-by-over grouped view"
              aria-label="Over-by-over grouped view"
            >
              <Layers size={13} />
            </button>
            <button
              type="button"
              className={viewMode === 'stream' ? 'active' : ''}
              onClick={() => setViewMode('stream')}
              title="Flat ball stream"
              aria-label="Flat ball stream"
            >
              <List size={13} />
            </button>
          </div>
        </div>
      )}

      {ordered.length === 0 ? (
        <div className="empty-state">
          No deliveries yet in this match. The live simulator will bowl shortly!
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state sm">
          No {filter} recorded yet in this innings.
        </div>
      ) : viewMode === 'overs' ? (
        <div className="ball-feed grouped-feed" aria-label="Over by over commentary feed">
          {groupedOvers.map((group) => (
            <section key={group.key} className="over-group">
              <div className="over-group-head">
                <div className="over-group-title">
                  <span className="over-group-badge">
                    {group.complete ? `END OF OV ${group.over}` : `OVER ${group.over}`}
                  </span>
                  <span className="over-group-meta">
                    Inn {group.innings} • {group.teamShort} • {group.bowler}
                  </span>
                </div>
                <div className="over-group-right">
                  <span className="over-group-runs">
                    {group.runs} run{group.runs === 1 ? '' : 's'}
                    {group.wickets > 0 ? `, ${group.wickets} wkt` : ''}
                  </span>
                </div>
              </div>

              {group.overSummaryBalls.length > 0 && (
                <div className="over-group-pills">
                  {group.overSummaryBalls.map((o, idx) => (
                    <span
                      key={idx}
                      className={`ball-pill sm ${outcomeClass(o)}`}
                      aria-label={outcomeLabel(o)}
                    >
                      {o}
                    </span>
                  ))}
                </div>
              )}

              <ul className="over-group-balls">
                {group.balls.map((ball) => (
                  <li
                    key={ball.seq}
                    className={`feed-item ${ball.isWicket ? 'feed-wicket' : ''}`}
                  >
                    <div className="feed-left">
                      <span className="feed-over">{ball.overBall}</span>
                      <span
                        className={`ball-pill ${outcomeClass(ball.outcome)}`}
                        aria-label={outcomeLabel(ball.outcome)}
                      >
                        {ball.outcome}
                      </span>
                    </div>
                    <div className="feed-content">
                      <div className="feed-meta">
                        <span className="feed-pair">
                          {ball.bowler} → <strong>{ball.batter}</strong>
                        </span>
                        <div className="feed-tags">
                          {ball.replayed && (
                            <span className="mini-tag tag-replay">replayed</span>
                          )}
                          <span className="mini-tag">#{ball.seq}</span>
                        </div>
                      </div>
                      <p className="feed-comm">
                        {ball.commentary || (
                          <span className="comm-pending">
                            {outcomeLabel(ball.outcome)} — generating commentary…
                          </span>
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <ul className="ball-feed" aria-label="Ball by ball commentary feed">
          {filtered.map((ball) => (
            <li
              key={ball.seq}
              className={`feed-item ${ball.isWicket ? 'feed-wicket' : ''}`}
            >
              <div className="feed-left">
                <span className="feed-over">{ball.overBall}</span>
                <span
                  className={`ball-pill ${outcomeClass(ball.outcome)}`}
                  aria-label={outcomeLabel(ball.outcome)}
                >
                  {ball.outcome}
                </span>
              </div>
              <div className="feed-content">
                <div className="feed-meta">
                  <span className="feed-pair">
                    {ball.bowler} → <strong>{ball.batter}</strong>
                  </span>
                  <div className="feed-tags">
                    {ball.replayed && (
                      <span className="mini-tag tag-replay">replayed</span>
                    )}
                    <span className="mini-tag">#{ball.seq}</span>
                  </div>
                </div>
                <p className="feed-comm">
                  {ball.commentary || (
                    <span className="comm-pending">
                      {outcomeLabel(ball.outcome)} — generating commentary…
                    </span>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
