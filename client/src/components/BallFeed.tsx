import { Sparkles } from 'lucide-react';
import type { BallRecord, InningsSummary } from '../types';
import { outcomeClass, outcomeLabel } from './Scoreboard';

interface Props {
  balls: BallRecord[];
  summaries: InningsSummary[];
}

export function BallFeed({ balls, summaries }: Props) {
  const ordered = [...balls].sort((a, b) => b.seq - a.seq);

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

      {ordered.length === 0 ? (
        <div className="empty-state">
          No deliveries yet in this match. The live simulator will bowl shortly!
        </div>
      ) : (
        <ul className="ball-feed" aria-label="Ball by ball commentary feed">
          {ordered.map((ball) => (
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
