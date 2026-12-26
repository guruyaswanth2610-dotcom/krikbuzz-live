import { BarChart3 } from 'lucide-react';
import type { Scorecard } from '../types';

interface Props {
  scorecard: Scorecard;
}

interface MetricRow {
  label: string;
  aVal: number;
  bVal: number;
  aDisplay?: string;
  bDisplay?: string;
  invertBetter?: boolean;
}

export function TeamComparison({ scorecard }: Props) {
  const inn1 = scorecard.innings.find((i) => i.innings === 1);
  const inn2 = scorecard.innings.find((i) => i.innings === 2);

  const teamAShort = inn1?.battingTeamShort ?? scorecard.battingTeamShort;
  const teamAName = inn1?.battingTeam ?? scorecard.battingTeam;
  const teamBShort = inn1?.bowlingTeamShort ?? scorecard.bowlingTeamShort;
  const teamBName = inn1?.bowlingTeam ?? scorecard.bowlingTeam;

  const aRuns = inn1?.runs ?? 0;
  const bRuns = inn2?.runs ?? 0;
  const aFours = inn1?.fours ?? 0;
  const bFours = inn2?.fours ?? 0;
  const aSixes = inn1?.sixes ?? 0;
  const bSixes = inn2?.sixes ?? 0;
  const aDots = inn1?.dotBalls ?? 0;
  const bDots = inn2?.dotBalls ?? 0;
  const aExtras = inn1?.extras ?? 0;
  const bExtras = inn2?.extras ?? 0;
  const aWkts = inn1?.wickets ?? 0;
  const bWkts = inn2?.wickets ?? 0;
  const aRR = inn1?.runRate ?? 0;
  const bRR = inn2?.runRate ?? 0;

  const projectedScore =
    scorecard.currentInnings === 1 && scorecard.legalBalls > 0
      ? Math.round((aRuns / scorecard.legalBalls) * scorecard.maxOvers * 6)
      : null;

  const metrics: MetricRow[] = [
    { label: 'Runs', aVal: aRuns, bVal: bRuns },
    {
      label: 'Run Rate',
      aVal: aRR,
      bVal: bRR,
      aDisplay: aRR.toFixed(2),
      bDisplay: bRR.toFixed(2),
    },
    { label: 'Fours', aVal: aFours, bVal: bFours },
    { label: 'Sixes', aVal: aSixes, bVal: bSixes },
    { label: 'Boundaries', aVal: aFours + aSixes, bVal: bFours + bSixes },
    { label: 'Dot Balls', aVal: aDots, bVal: bDots, invertBetter: true },
    { label: 'Extras', aVal: aExtras, bVal: bExtras, invertBetter: true },
    { label: 'Wickets Lost', aVal: aWkts, bVal: bWkts, invertBetter: true },
  ];

  // Build over-by-over Manhattan & cumulative worm data
  const maxOvers = scorecard.maxOvers;
  const oversAxis = Array.from({ length: maxOvers }, (_, idx) => idx + 1);
  const inn1RunsByOver = oversAxis.map(
    (ov) => inn1?.overSummaries.find((o) => o.over === ov)?.runs ?? null,
  );
  const inn2RunsByOver = oversAxis.map(
    (ov) => inn2?.overSummaries.find((o) => o.over === ov)?.runs ?? null,
  );

  const maxOverRuns = Math.max(
    12,
    ...inn1RunsByOver.map((v) => v ?? 0),
    ...inn2RunsByOver.map((v) => v ?? 0),
  );

  // Cumulative worm points
  const buildWorm = (vals: Array<number | null>) => {
    const pts: Array<{ over: number; total: number }> = [{ over: 0, total: 0 }];
    let running = 0;
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] === null) break;
      running += vals[i]!;
      pts.push({ over: i + 1, total: running });
    }
    return pts;
  };
  const wormA = buildWorm(inn1RunsByOver);
  const wormB = buildWorm(inn2RunsByOver);
  const wormMaxY = Math.max(
    20,
    scorecard.target ?? 0,
    ...wormA.map((p) => p.total),
    ...wormB.map((p) => p.total),
  );

  const svgW = 360;
  const svgH = 148;
  const padL = 32;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const xForOver = (ov: number) => padL + (ov / Math.max(1, maxOvers)) * plotW;
  const yForRuns = (r: number) => padT + plotH - (r / wormMaxY) * plotH;

  const polyline = (pts: Array<{ over: number; total: number }>) =>
    pts.map((p) => `${xForOver(p.over).toFixed(1)},${yForRuns(p.total).toFixed(1)}`).join(' ');

  return (
    <div className="panel-body comparison-panel">
      {/* Header Legend */}
      <div className="cmp-header">
        <div className="cmp-team cmp-a">
          <span className="cmp-dot dot-a" />
          <div>
            <strong>{teamAShort}</strong>
            <span className="cmp-sub">
              {inn1 ? `${inn1.runs}/${inn1.wickets} (${inn1.overs})` : 'Yet to bat'}
            </span>
          </div>
        </div>
        <span className="cmp-vs">VS</span>
        <div className="cmp-team cmp-b">
          <div>
            <strong>{teamBShort}</strong>
            <span className="cmp-sub">
              {inn2 ? `${inn2.runs}/${inn2.wickets} (${inn2.overs})` : 'Yet to bat'}
            </span>
          </div>
          <span className="cmp-dot dot-b" />
        </div>
      </div>

      {projectedScore !== null && (
        <div className="projected-banner">
          <BarChart3 size={14} />
          <span>
            {teamAName} projected total at CRR{' '}
            <strong>{aRR.toFixed(2)}</strong>: <strong>{projectedScore}</strong>{' '}
            runs ({maxOvers} ov)
          </span>
        </div>
      )}

      {/* Dual-bar head-to-head stats */}
      <div className="cmp-bars" role="region" aria-label="Team statistics comparison">
        {metrics.map((m) => {
          const total = Math.max(1, m.aVal + m.bVal);
          const aPct = m.aVal === 0 && m.bVal === 0 ? 50 : (m.aVal / total) * 100;
          const bPct = 100 - aPct;
          const aLeads = m.invertBetter ? m.aVal < m.bVal : m.aVal > m.bVal;
          const bLeads = m.invertBetter ? m.bVal < m.aVal : m.bVal > m.aVal;

          return (
            <div key={m.label} className="cmp-row">
              <div className="cmp-row-nums">
                <span className={`cmp-num ${aLeads ? 'lead-a' : ''}`}>
                  {m.aDisplay ?? m.aVal}
                </span>
                <span className="cmp-metric-label">{m.label}</span>
                <span className={`cmp-num ${bLeads ? 'lead-b' : ''}`}>
                  {m.bDisplay ?? m.bVal}
                </span>
              </div>
              <div className="cmp-track" aria-hidden="true">
                <div className="cmp-fill-a" style={{ width: `${aPct}%` }} />
                <div className="cmp-fill-b" style={{ width: `${bPct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Over-by-over Manhattan Comparison */}
      <div className="chart-card">
        <div className="chart-head">
          <h4>Runs Per Over (Manhattan)</h4>
          <div className="chart-legend">
            <span><i className="dot-a" /> {teamAShort}</span>
            <span><i className="dot-b" /> {teamBShort}</span>
          </div>
        </div>
        <div className="manhattan-grid" aria-label="Over by over runs comparison">
          {oversAxis.map((ov, i) => {
            const rA = inn1RunsByOver[i];
            const rB = inn2RunsByOver[i];
            const hA = rA !== null ? Math.max(6, (rA / maxOverRuns) * 100) : 0;
            const hB = rB !== null ? Math.max(6, (rB / maxOverRuns) * 100) : 0;
            return (
              <div key={ov} className="m-col">
                <div className="m-bars">
                  <div className="m-bar-wrap" title={`${teamAShort} Ov ${ov}: ${rA ?? '-'} runs`}>
                    {rA !== null && <span className="m-val">{rA}</span>}
                    <div className="m-bar bar-a" style={{ height: `${hA}%` }} />
                  </div>
                  <div className="m-bar-wrap" title={`${teamBShort} Ov ${ov}: ${rB ?? '-'} runs`}>
                    {rB !== null && <span className="m-val">{rB}</span>}
                    <div className="m-bar bar-b" style={{ height: `${hB}%` }} />
                  </div>
                </div>
                <span className="m-over">Ov {ov}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cumulative Worm Chart */}
      <div className="chart-card">
        <div className="chart-head">
          <h4>Score Progression (Worm)</h4>
          <span className="muted-sm">
            {teamAName} vs {teamBName}
          </span>
        </div>
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="worm-svg"
          role="img"
          aria-label={`Cumulative score progression comparing ${teamAName} and ${teamBName}`}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + plotH - t * plotH;
            const label = Math.round(t * wormMaxY);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  className="worm-grid"
                />
                <text x={padL - 5} y={y + 3} textAnchor="end" className="worm-axis">
                  {label}
                </text>
              </g>
            );
          })}

          {oversAxis.map((ov) => (
            <text
              key={ov}
              x={xForOver(ov)}
              y={svgH - 6}
              textAnchor="middle"
              className="worm-axis"
            >
              {ov}
            </text>
          ))}

          {scorecard.target !== null && (
            <g>
              <line
                x1={padL}
                y1={yForRuns(scorecard.target)}
                x2={svgW - padR}
                y2={yForRuns(scorecard.target)}
                className="worm-target"
              />
              <text
                x={svgW - padR}
                y={Math.max(10, yForRuns(scorecard.target) - 4)}
                textAnchor="end"
                className="worm-target-label"
              >
                Target {scorecard.target}
              </text>
            </g>
          )}

          {wormA.length > 1 && (
            <>
              <polyline points={polyline(wormA)} className="worm-line-a" />
              {wormA.slice(1).map((p) => (
                <circle
                  key={`a-${p.over}`}
                  cx={xForOver(p.over)}
                  cy={yForRuns(p.total)}
                  r={3.2}
                  className="worm-pt-a"
                />
              ))}
            </>
          )}

          {wormB.length > 1 && (
            <>
              <polyline points={polyline(wormB)} className="worm-line-b" />
              {wormB.slice(1).map((p) => (
                <circle
                  key={`b-${p.over}`}
                  cx={xForOver(p.over)}
                  cy={yForRuns(p.total)}
                  r={3.2}
                  className="worm-pt-b"
                />
              ))}
            </>
          )}
        </svg>
      </div>
    </div>
  );
}
