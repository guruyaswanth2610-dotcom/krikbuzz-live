import { MapPin, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { TEAMS_DIRECTORY, type TeamDirectoryEntry } from '../crexData';
import { TeamFlag } from './TeamFlag';
import { TeamLogo } from './TeamLogo';

const GROUPS: Array<'All' | TeamDirectoryEntry['group']> = [
  'All',
  'International',
  'IPL',
  'WPL',
  'SA20',
  'BBL',
  'MLC',
];

export function TeamsPanel() {
  const [group, setGroup] = useState<'All' | TeamDirectoryEntry['group']>('All');
  const visible = TEAMS_DIRECTORY.filter((t) =>
    group === 'All' ? true : t.group === group,
  );

  return (
    <div className="crex-page">
      <section className="tournament-banner">
        <div className="banner-flex">
          <div>
            <span className="summary-badge">
              <Users size={13} /> Teams Directory
            </span>
            <h2>International & Franchise Cricket Teams</h2>
            <p className="muted-sm">
              Explore {TEAMS_DIRECTORY.length} teams across ICC nations, all 10 IPL franchises, WPL, SA20, BBL, and MLC.
            </p>
          </div>
          <div className="filter-pills" role="tablist" aria-label="Filter teams by group">
            {GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={group === g}
                className={`filter-pill ${group === g ? 'active' : ''}`}
                onClick={() => setGroup(g)}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="teams-grid">
        {visible.map((t) => (
          <article key={`${t.group}-${t.short}`} className="team-dir-card">
            <div className="tdc-head">
              {t.flag ? (
                <TeamFlag code={t.flag} fallbackShort={t.short} label={t.name} />
              ) : (
                <TeamLogo short={t.short} name={t.name} />
              )}
              <div className="tdc-title">
                <h3>{t.name}</h3>
                <span className="tdc-group">
                  {t.group}
                  {t.ranking ? ` • ${t.ranking}` : ''}
                </span>
              </div>
              {t.titles > 0 && (
                <span className="titles-pill" title={`${t.titles} title${t.titles === 1 ? '' : 's'}`}>
                  <Trophy size={11} /> {t.titles}
                </span>
              )}
            </div>
            <div className="tdc-meta">
              <span>
                <strong>Captain:</strong> {t.captain}
              </span>
              <span className="tdc-venue">
                <MapPin size={12} /> {t.venue}
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
