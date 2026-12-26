import { Bell, BellOff, Radio, Wifi, WifiOff, Zap } from 'lucide-react';
import type { BallRecord, MatchInfo, Scorecard } from '../types';
import type { ConnectionState } from '../useMatchSocket';

interface Props {
  match: MatchInfo;
  scorecard: Scorecard;
  latestBall: BallRecord | null;
  wsStatus: ConnectionState;
  replayedCount: number;
  notificationsEnabled: boolean;
  onToggleNotifications: () => void;
}

export function outcomeClass(outcome: string): string {
  if (outcome === 'W') return 'pill-wicket';
  if (outcome === '6') return 'pill-six';
  if (outcome === '4') return 'pill-four';
  if (outcome === 'Wd' || outcome === 'Nb') return 'pill-extra';
  if (outcome === '0') return 'pill-dot';
  return 'pill-run';
}

export function outcomeLabel(outcome: string): string {
  if (outcome === 'W') return 'Wicket';
  if (outcome === 'Wd') return 'Wide';
  if (outcome === 'Nb') return 'No ball';
  if (outcome === '0') return 'Dot ball';
  return `${outcome} run${outcome === '1' ? '' : 's'}`;
}

export function Scoreboard({
  match,
  scorecard,
  latestBall,
  wsStatus,
  replayedCount,
  notificationsEnabled,
  onToggleNotifications,
}: Props) {
  const inn1 = scorecard.innings.find((i) => i.innings === 1);
  const activeInn =
    scorecard.innings.find((i) => i.innings === scorecard.currentInnings) ||
    scorecard.innings[0];

  const strikerRow = activeInn?.batting.find(
    (b) => b.name === scorecard.striker,
  );
  const nonStrikerRow = activeInn?.batting.find(
    (b) => b.name === scorecard.nonStriker,
  );
  const bowlerRow = activeInn?.bowling.find(
    (b) => b.name === scorecard.currentBowler,
  );

  const chaseProgress =
    scorecard.target && scorecard.target > 0
      ? Math.min(100, Math.round((scorecard.runs / scorecard.target) * 100))
      : 0;

  return (
    <section
      className="scoreboard-card"
      aria-label="Live match scoreboard"
    >
      <div className="sb-top-row">
        <div className="sb-meta">
          <span
            className={`status-pill ${
              wsStatus === 'live'
                ? 'status-live'
                : wsStatus === 'offline'
                  ? 'status-offline'
                  : 'status-sync'
            }`}
            aria-live="polite"
          >
            {wsStatus === 'live' ? (
              <>
                <Radio size={12} className="pulse-icon" /> LIVE
              </>
            ) : wsStatus === 'offline' ? (
              <>
                <WifiOff size={12} /> OFFLINE
              </>
            ) : (
              <>
                <Wifi size={12} /> {wsStatus === 'syncing' ? 'SYNCING' : 'RECONNECTING'}
              </>
            )}
          </span>
          <span className="sb-venue">
            {match.venue} • Cycle #{scorecard.cycle}
          </span>
        </div>

        <button
          type="button"
          className={`icon-pill-btn ${notificationsEnabled ? 'active' : ''}`}
          onClick={onToggleNotifications}
          aria-label={
            notificationsEnabled
              ? 'Disable wicket push notifications'
              : 'Enable wicket push notifications'
          }
          title={
            notificationsEnabled
              ? 'Wicket alerts ON'
              : 'Get notified on wickets'
          }
        >
          {notificationsEnabled ? <Bell size={14} /> : <BellOff size={14} />}
          <span className="hide-xs">{notificationsEnabled ? 'Alerts On' : 'Alerts'}</span>
        </button>
      </div>

      {replayedCount > 0 && (
        <div className="replay-banner" role="status">
          <Zap size={13} /> Caught up with {replayedCount} missed ball
          {replayedCount === 1 ? '' : 's'} in exact order.
        </div>
      )}

      {wsStatus === 'offline' && (
        <div className="offline-banner" role="alert">
          <WifiOff size={14} /> You are offline — showing your last cached scorecard. Will replay missed balls when back online.
        </div>
      )}

      <div className="sb-main">
        <div className="sb-team-block">
          <div className="sb-match-title">{match.title}</div>
          <div className="sb-score-line" aria-live="polite" aria-atomic="true">
            <span className="sb-team-code">{scorecard.battingTeamShort}</span>
            <span className="sb-score-num">
              {scorecard.runs}/{scorecard.wickets}
            </span>
            <span className="sb-overs">({scorecard.overs} / {scorecard.maxOvers})</span>
          </div>

          {scorecard.currentInnings === 2 && inn1 && (
            <div className="sb-prev-inn">
              {inn1.battingTeamShort} {inn1.runs}/{inn1.wickets} ({inn1.overs})
              {scorecard.target !== null && ` • Target ${scorecard.target}`}
            </div>
          )}

          {scorecard.resultText ? (
            <div className="sb-result">{scorecard.resultText}</div>
          ) : scorecard.status === 'innings_break' ? (
            <div className="sb-result sb-break">
              Innings Break • {scorecard.bowlingTeamShort} need{' '}
              {scorecard.target} to win
            </div>
          ) : scorecard.runsNeeded !== null && scorecard.ballsRemaining !== null ? (
            <div className="sb-chase-block">
              <div className="sb-chase-text">
                Need <strong>{scorecard.runsNeeded}</strong> off{' '}
                <strong>{scorecard.ballsRemaining}</strong> balls • RRR{' '}
                <strong>{scorecard.requiredRunRate?.toFixed(2)}</strong>
              </div>
              <div className="chase-bar" aria-hidden="true">
                <div
                  className="chase-bar-fill"
                  style={{ width: `${chaseProgress}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="sb-stats-grid">
          <div className="sb-stat">
            <span className="sb-stat-label">CRR</span>
            <span className="sb-stat-val">{scorecard.runRate.toFixed(2)}</span>
          </div>
          <div className="sb-stat">
            <span className="sb-stat-label">INN</span>
            <span className="sb-stat-val">{scorecard.currentInnings}/2</span>
          </div>
          <div className="sb-stat">
            <span className="sb-stat-label">SEQ</span>
            <span className="sb-stat-val">#{scorecard.lastSeq}</span>
          </div>
        </div>
      </div>

      {/* Active crease */}
      <div className="sb-crease">
        <div className="crease-group">
          <div className="crease-player striker">
            <span className="player-name">{scorecard.striker}*</span>
            <span className="player-stat">
              {strikerRow ? `${strikerRow.runs} (${strikerRow.balls})` : '0 (0)'}
            </span>
          </div>
          <div className="crease-player">
            <span className="player-name">{scorecard.nonStriker}</span>
            <span className="player-stat">
              {nonStrikerRow
                ? `${nonStrikerRow.runs} (${nonStrikerRow.balls})`
                : '0 (0)'}
            </span>
          </div>
        </div>

        <div className="crease-bowler">
          <span className="bowler-tag">BOWL</span>
          <span className="player-name">{scorecard.currentBowler}</span>
          <span className="player-stat">
            {bowlerRow
              ? `${bowlerRow.wickets}/${bowlerRow.runsConceded} (${bowlerRow.overs})`
              : '0/0 (0.0)'}
          </span>
        </div>
      </div>

      {/* Current over strip */}
      <div className="over-strip" aria-label={`Over ${scorecard.currentOver} deliveries`}>
        <span className="over-strip-label">OVER {scorecard.currentOver}</span>
        <div className="over-pills">
          {scorecard.currentOverBalls.length === 0 ? (
            <span className="over-empty">Waiting for first ball…</span>
          ) : (
            scorecard.currentOverBalls.map((outcome, i) => (
              <span
                key={`${scorecard.currentOver}-${i}-${outcome}`}
                className={`ball-pill ${outcomeClass(outcome)}`}
                aria-label={outcomeLabel(outcome)}
              >
                {outcome}
              </span>
            ))
          )}
        </div>
      </div>

      {/* Live AI commentary ticker */}
      {latestBall && (
        <div
          className={`ticker-bar ${latestBall.isWicket ? 'ticker-wicket' : latestBall.outcome === '6' ? 'ticker-six' : latestBall.outcome === '4' ? 'ticker-four' : ''}`}
          aria-live="polite"
        >
          <span className="ticker-badge">{latestBall.outcome}</span>
          <p className="ticker-text">
            {latestBall.commentary ||
              `${latestBall.overBall}: ${latestBall.bowler} to ${latestBall.batter} — ${outcomeLabel(latestBall.outcome)}.`}
          </p>
        </div>
      )}
    </section>
  );
}
