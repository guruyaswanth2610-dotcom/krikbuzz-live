import { ArrowDown, ArrowUp, Minus, Trophy } from 'lucide-react';
import { useState } from 'react';
import {
  ICC_RANKINGS,
  type RankingFormat,
  type RankingRole,
} from '../crexData';
import { TeamFlag } from './TeamFlag';

const FORMATS: RankingFormat[] = ['T20I', 'ODI', 'TEST'];
const ROLES: RankingRole[] = ['Teams', 'Batters', 'Bowlers', 'All-Rounders'];

export function RankingsPanel() {
  const [gender, setGender] = useState<'men' | 'women'>('men');
  const [format, setFormat] = useState<RankingFormat>('T20I');
  const [role, setRole] = useState<RankingRole>('Teams');

  const rows = ICC_RANKINGS[gender][format][role] || [];
  const maxRating = Math.max(100, ...rows.map((r) => r.rating));

  return (
    <div className="crex-page">
      <section className="tournament-banner">
        <div className="banner-flex">
          <div>
            <span className="summary-badge">
              <Trophy size={13} /> Official ICC Rankings
            </span>
            <h2>
              {gender === 'men' ? "Men's" : "Women's"} {format} {role} Rankings
            </h2>
            <p className="muted-sm">
              Switch between Men&apos;s & Women&apos;s international rankings across T20I, ODI, and Test cricket.
            </p>
          </div>
          <div className="series-switcher" role="tablist" aria-label="Gender">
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

      <div className="rankings-controls">
        <div className="filter-pills" role="tablist" aria-label="Format">
          {FORMATS.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={format === f}
              className={`filter-pill ${format === f ? 'active' : ''}`}
              onClick={() => setFormat(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="filter-pills" role="tablist" aria-label="Category">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={role === r}
              className={`filter-pill ${role === r ? 'active' : ''}`}
              onClick={() => setRole(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <section className="panel">
        <div className="panel-body">
          <div className="table-scroll">
            <table className="stats-table standings-table">
              <thead>
                <tr>
                  <th>Pos</th>
                  <th>Trend</th>
                  <th>{role === 'Teams' ? 'Team' : 'Player'}</th>
                  <th>Country</th>
                  <th className="num">Rating</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.rank}-${r.name}`} className={r.rank === 1 ? 'row-champion' : ''}>
                    <td className="num strong">#{r.rank}</td>
                    <td>
                      {r.delta > 0 ? (
                        <span className="delta-up">
                          <ArrowUp size={12} /> {r.delta}
                        </span>
                      ) : r.delta < 0 ? (
                        <span className="delta-down">
                          <ArrowDown size={12} /> {Math.abs(r.delta)}
                        </span>
                      ) : (
                        <span className="delta-flat">
                          <Minus size={12} />
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="standing-team">
                        <TeamFlag code={r.flag} fallbackShort={r.team} size="sm" label={r.name} />
                        <span className="tbl-name">{r.name}</span>
                      </div>
                    </td>
                    <td className="muted-sm">{r.team}</td>
                    <td className="num">
                      <div className="rank-rating-cell">
                        <div className="rating-track sm" aria-hidden="true">
                          <div
                            className="rating-fill"
                            style={{ width: `${Math.max(20, (r.rating / maxRating) * 100)}%` }}
                          />
                        </div>
                        <span className="pts-cell">{r.rating}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
