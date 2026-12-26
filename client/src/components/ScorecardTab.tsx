import type { Scorecard } from '../types';
import { outcomeClass } from './Scoreboard';

interface Props {
  scorecard: Scorecard;
}

export function ScorecardTab({ scorecard }: Props) {
  return (
    <div className="panel-body scorecard-tables">
      {[...scorecard.innings].reverse().map((inn) => (
        <section key={inn.innings} className="inn-section">
          <div className="inn-header">
            <h3>
              {inn.battingTeam}{' '}
              <span className="inn-tag">Innings {inn.innings}</span>
            </h3>
            <span className="inn-score">
              {inn.runs}/{inn.wickets} ({inn.overs} ov • CRR {inn.runRate.toFixed(2)})
            </span>
          </div>

          <div className="table-scroll">
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Batter</th>
                  <th className="num">R</th>
                  <th className="num">B</th>
                  <th className="num">4s</th>
                  <th className="num">6s</th>
                  <th className="num">SR</th>
                </tr>
              </thead>
              <tbody>
                {inn.batting.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="empty-cell">
                      Innings has not started yet.
                    </td>
                  </tr>
                ) : (
                  inn.batting.map((b) => (
                    <tr key={b.name} className={b.onStrike ? 'row-striker' : ''}>
                      <td>
                        <div className="tbl-name">
                          {b.name}
                          {b.onStrike ? '*' : ''}
                        </div>
                        <div className="tbl-sub">{b.dismissal}</div>
                      </td>
                      <td className="num strong">{b.runs}</td>
                      <td className="num">{b.balls}</td>
                      <td className="num">{b.fours}</td>
                      <td className="num">{b.sixes}</td>
                      <td className="num">{b.strikeRate.toFixed(1)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="inn-meta-line">
            Extras: <strong>{inn.extras}</strong> • Boundaries:{' '}
            <strong>{inn.fours}×4</strong>, <strong>{inn.sixes}×6</strong>
          </div>

          <div className="table-scroll">
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Bowler</th>
                  <th className="num">O</th>
                  <th className="num">M</th>
                  <th className="num">R</th>
                  <th className="num">W</th>
                  <th className="num">ECO</th>
                </tr>
              </thead>
              <tbody>
                {inn.bowling.map((b) => (
                  <tr key={b.name}>
                    <td className="tbl-name">{b.name}</td>
                    <td className="num">{b.overs}</td>
                    <td className="num">{b.maidens}</td>
                    <td className="num">{b.runsConceded}</td>
                    <td className="num strong">{b.wickets}</td>
                    <td className="num">{b.economy.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {inn.fallOfWickets.length > 0 && (
            <div className="fow-block">
              <div className="sub-label">Fall of wickets</div>
              <div className="fow-list">
                {inn.fallOfWickets.map((f) => (
                  <span key={f.wicketNumber} className="fow-chip">
                    {f.wicketNumber}-{f.score} ({f.batter}, {f.overBall})
                  </span>
                ))}
              </div>
            </div>
          )}

          {inn.overSummaries.length > 0 && (
            <div className="overs-breakdown">
              <div className="sub-label">Over by over</div>
              <div className="over-rows">
                {inn.overSummaries.map((ov) => (
                  <div key={ov.over} className="over-row">
                    <span className="over-row-num">Ov {ov.over}</span>
                    <div className="over-row-pills">
                      {ov.balls.map((o, idx) => (
                        <span
                          key={idx}
                          className={`ball-pill sm ${outcomeClass(o)}`}
                        >
                          {o}
                        </span>
                      ))}
                    </div>
                    <span className="over-row-total">
                      {ov.runs}r{ov.complete ? ` (${ov.bucket})` : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
