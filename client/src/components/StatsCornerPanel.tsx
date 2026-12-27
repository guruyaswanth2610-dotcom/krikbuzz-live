import { Award, BarChart3 } from 'lucide-react';
import { useState } from 'react';
import { STATS_CORNER } from '../crexData';
import { TeamFlag } from './TeamFlag';
import { TeamLogo } from './TeamLogo';

const SCOPES = ['IPL', 'WPL', 'ICC T20I'] as const;

export function StatsCornerPanel() {
  const [scope, setScope] = useState<(typeof SCOPES)[number]>('IPL');
  const categories = STATS_CORNER[scope];

  return (
    <div className="crex-page">
      <section className="tournament-banner">
        <div className="banner-flex">
          <div>
            <span className="summary-badge">
              <BarChart3 size={13} /> Stats Corner
            </span>
            <h2>Tournament Leaders & Records</h2>
            <p className="muted-sm">
              Orange Cap, Purple Cap, top six-hitters, and most economical bowlers across IPL, WPL, and ICC T20Is.
            </p>
          </div>
          <div className="series-switcher" role="tablist" aria-label="Select stats competition">
            {SCOPES.map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={scope === s}
                className={scope === s ? 'active' : ''}
                onClick={() => setScope(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="stats-cards-grid">
        {categories.map((cat) => (
          <section key={`${scope}-${cat.id}`} className="panel">
            <div className="panel-body">
              <div className="fixtures-header">
                <div className="section-title-row">
                  <Award size={16} className="gold-icon" />
                  <h3>{cat.title}</h3>
                </div>
                <span className="open-badge">{cat.badge}</span>
              </div>

              <ol className="stats-leader-list">
                {cat.leaders.map((leader) => (
                  <li
                    key={leader.player}
                    className={`leader-row ${leader.rank === 1 ? 'leader-top' : ''}`}
                  >
                    <span className={`lb-rank rank-${leader.rank}`}>
                      #{leader.rank}
                    </span>
                    {leader.flag ? (
                      <TeamFlag
                        code={leader.flag}
                        fallbackShort={leader.teamShort}
                        size="sm"
                        label={leader.team}
                      />
                    ) : (
                      <TeamLogo short={leader.teamShort} name={leader.team} size="sm" />
                    )}
                    <div className="lb-info">
                      <span className="lb-name">{leader.player}</span>
                      <span className="lb-sub">
                        {leader.team} • {leader.sub}
                      </span>
                    </div>
                    <span className="leader-val">{leader.value}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
