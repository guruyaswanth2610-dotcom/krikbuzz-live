import { Bell, BellOff, Radio, TrendingUp, Users, Wifi, WifiOff, Zap } from 'lucide-react';
import {
  buildRecentRibbon,
  computeCurrentPartnership,
  computeProjectedScores,
  computeWinProbability,
} from '../cricketAnalytics';
import type { BallRecord, MatchInfo, Scorecard } from '../types';
import type { ConnectionState } from '../useMatchSocket';
import { TeamFlag } from './TeamFlag';

export interface EventOverlay {
  key: number;
  kind: 'wicket' | 'four' | 'six';
  title: string;
  subtitle: string;
}

interface Props {
  match: MatchInfo;
  scorecard: Scorecard;
  balls: BallRecord[];
  latestBall: BallRecord | null;
  wsStatus: ConnectionState;
  replayedCount: number;
  notificationsEnabled: boolean;
  onToggleNotifications: () => void;
  eventOverlay: EventOverlay | null;
  onDismissOverlay: () => void;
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

function eventBannerText(outcome: string): { main: string; sub: string; cls: string } {
  switch (outcome) {
    case 'W':
      return { main: 'W', sub: 'WICKET!', cls: 'evt-wicket' };
    case '6':
      return { main: '6', sub: 'SIX!', cls: 'evt-six' };
    case '4':
      return { main: '4', sub: 'FOUR!', cls: 'evt-four' };
    case 'Wd':
      return { main: 'Wd', sub: 'WIDE', cls: 'evt-extra' };
    case 'Nb':
      return { main: 'Nb', sub: 'NO BALL', cls: 'evt-extra' };
    case '0':
      return { main: '0', sub: 'DOT', cls: 'evt-dot' };
    default:
      return { main: outcome, sub: `RUN${outcome === '1' ? '' : 'S'}`, cls: 'evt-run' };
  }
}

export function Scoreboard({
  match,
  scorecard,
  balls,
  latestBall,
  wsStatus,
  replayedCount,
  notificationsEnabled,
  onToggleNotifications,
  eventOverlay,
  onDismissOverlay,
}: Props) {
  const inn1 = scorecard.innings.find((i) => i.innings === 1);
  const activeInn =
    scorecard.innings.find((i) => i.innings === scorecard.currentInnings) ||
    scorecard.innings[0];

  const strikerRow = activeInn?.batting.find((b) => b.name === scorecard.striker);
  const nonStrikerRow = activeInn?.batting.find((b) => b.name === scorecard.nonStriker);
  const bowlerRow = activeInn?.bowling.find((b) => b.name === scorecard.currentBowler);

  const winProb = computeWinProbability(scorecard);
  const partnership = computeCurrentPartnership(balls, scorecard);
  const projected = computeProjectedScores(scorecard);
  const ribbon = buildRecentRibbon(balls, scorecard);

  const battingFlag =
    scorecard.currentInnings === 1 ? match.teamAFlag : match.teamBFlag;
  const evt = latestBall ? eventBannerText(latestBall.outcome) : null;

  const chaseProgress =
    scorecard.target && scorecard.target > 0
      ? Math.min(100, Math.round((scorecard.runs / scorecard.target) * 100))
      : 0;

  return (
    <section className={`crex-hero ${eventOverlay ? 'has-overlay' : ''}`} aria-label="Live match scoreboard">
      {eventOverlay && (
        <div
          key={eventOverlay.key}
          className={`event-overlay-layer overlay-${eventOverlay.kind}`}
          role="alert"
          aria-live="assertive"
          onClick={onDismissOverlay}
          title="Click to dismiss"
        >
          <div className="event-overlay-title">{eventOverlay.title}</div>
          <div className="event-overlay-pill">{eventOverlay.subtitle}</div>
        </div>
      )}

      <div className={`crex-hero-inner ${eventOverlay ? 'blurred' : ''}`}>
      {/* Status top bar */}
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
                <Radio size={11} className="pulse-icon" /> LIVE
              </>
            ) : wsStatus === 'offline' ? (
              <>
                <WifiOff size={11} /> OFFLINE
              </>
            ) : (
              <>
                <Wifi size={11} /> {wsStatus === 'syncing' ? 'SYNCING' : 'RECONNECTING'}
              </>
            )}
          </span>
          <span className="crex-fmt-tag">{match.format || 'T20'}</span>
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
        >
          {notificationsEnabled ? <Bell size={13} /> : <BellOff size={13} />}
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
          <WifiOff size={14} /> Offline — showing cached scorecard. Missed balls will replay automatically on reconnect.
        </div>
      )}

      {/* CREX Main Score Row + Live Ball Callout Box */}
      <div className="crex-score-grid">
        <div className="crex-score-left">
          <div className="crex-team-header">
            <TeamFlag
              code={battingFlag}
              fallbackShort={scorecard.battingTeamShort}
              label={scorecard.battingTeam}
            />
            <span className="crex-team-name">{scorecard.battingTeam}</span>
            <span className="crex-inn-pill">INN {scorecard.currentInnings}</span>
          </div>

          <div className="crex-score-line" aria-live="polite" aria-atomic="true">
            <span className="crex-big-score">
              {scorecard.runs}-{scorecard.wickets}
            </span>
            <span className="crex-overs">
              {scorecard.overs}
              <span className="crex-overs-max"> / {scorecard.maxOvers}</span>
            </span>
          </div>

          <div className="crex-rates-row">
            <span className="crex-rate-chip">
              CRR <strong>{scorecard.runRate.toFixed(2)}</strong>
            </span>
            {scorecard.requiredRunRate !== null && scorecard.currentInnings === 2 && (
              <span className="crex-rate-chip rrr">
                RRR <strong>{scorecard.requiredRunRate.toFixed(2)}</strong>
              </span>
            )}
            <span className="crex-rate-chip">
              <Users size={11} /> P&apos;ship{' '}
              <strong>
                {partnership.runs} ({partnership.balls})
              </strong>
            </span>
            <span className="crex-rate-chip muted">SEQ #{scorecard.lastSeq}</span>
          </div>

          {scorecard.currentInnings === 2 && inn1 && (
            <div className="crex-prev-line">
              {inn1.battingTeamShort} <strong>{inn1.runs}-{inn1.wickets}</strong> ({inn1.overs})
              {scorecard.target !== null && (
                <span> • Target <strong>{scorecard.target}</strong></span>
              )}
            </div>
          )}

          {scorecard.resultText ? (
            <div className="sb-result">{scorecard.resultText}</div>
          ) : scorecard.status === 'innings_break' ? (
            <div className="sb-result sb-break">
              Innings Break • {scorecard.bowlingTeamShort} need {scorecard.target} to win
            </div>
          ) : scorecard.runsNeeded !== null && scorecard.ballsRemaining !== null ? (
            <div className="crex-chase-wrap">
              <div className="crex-chase-text">
                {scorecard.battingTeamShort} need{' '}
                <strong>{scorecard.runsNeeded} runs</strong> in{' '}
                <strong>{scorecard.ballsRemaining} balls</strong>
              </div>
              <div className="chase-bar" aria-hidden="true">
                <div className="chase-bar-fill" style={{ width: `${chaseProgress}%` }} />
              </div>
            </div>
          ) : null}
        </div>

        {/* Iconic CREX live ball event box */}
        <div
          key={latestBall ? `evt-${latestBall.seq}` : 'evt-idle'}
          className={`crex-event-box ${evt ? evt.cls : 'evt-dot'}`}
          aria-live="assertive"
        >
          <span className="crex-evt-main">{evt ? evt.main : '•'}</span>
          <span className="crex-evt-sub">{evt ? evt.sub : 'READY'}</span>
        </div>
      </div>

      {/* CREX Signature Live Win Probability Meter */}
      <div className="win-prob-card" aria-label="Live win probability">
        <div className="wp-top">
          <span className="wp-team wp-a">
            <strong>{winProb.teamAShort}</strong> {winProb.teamAPct}%
          </span>
          <span className="wp-label">
            <TrendingUp size={11} /> WIN PROBABILITY • {winProb.summary}
          </span>
          <span className="wp-team wp-b">
            {winProb.teamBPct}% <strong>{winProb.teamBShort}</strong>
          </span>
        </div>
        <div className="wp-track" aria-hidden="true">
          <div className="wp-fill-a" style={{ width: `${winProb.teamAPct}%` }} />
          <div className="wp-fill-b" style={{ width: `${winProb.teamBPct}%` }} />
        </div>
      </div>

      {/* Projected Score strip (Innings 1) */}
      {projected && (
        <div className="projected-strip" aria-label="Projected innings score">
          <span className="proj-title">PROJECTED ({scorecard.maxOvers} OV)</span>
          <div className="proj-values">
            <span>
              {(Math.max(4, scorecard.runRate - 1.5)).toFixed(1)} rpo{' '}
              <strong>{projected.conservative}</strong>
            </span>
            <span className="proj-mid">
              {scorecard.runRate.toFixed(1)} rpo{' '}
              <strong>{projected.atCurrent}</strong>
            </span>
            <span>
              {(scorecard.runRate + 2).toFixed(1)} rpo{' '}
              <strong>{projected.aggressive}</strong>
            </span>
          </div>
        </div>
      )}

      {/* CREX Active Batters & Bowler Cards */}
      <div className="crex-crease-grid">
        <div className="crease-card active-batter">
          <div className="cc-top">
            <span className="cc-name">{scorecard.striker}*</span>
            <span className="cc-score">
              {strikerRow ? (
                <>
                  <strong>{strikerRow.runs}</strong>
                  <span className="cc-balls">({strikerRow.balls})</span>
                </>
              ) : (
                <>
                  <strong>0</strong>
                  <span className="cc-balls">(0)</span>
                </>
              )}
            </span>
          </div>
          <div className="cc-sub">
            4s: {strikerRow?.fours ?? 0} • 6s: {strikerRow?.sixes ?? 0} • SR:{' '}
            {strikerRow ? strikerRow.strikeRate.toFixed(1) : '0.0'}
          </div>
        </div>

        <div className="crease-card">
          <div className="cc-top">
            <span className="cc-name">{scorecard.nonStriker}</span>
            <span className="cc-score">
              {nonStrikerRow ? (
                <>
                  <strong>{nonStrikerRow.runs}</strong>
                  <span className="cc-balls">({nonStrikerRow.balls})</span>
                </>
              ) : (
                <>
                  <strong>0</strong>
                  <span className="cc-balls">(0)</span>
                </>
              )}
            </span>
          </div>
          <div className="cc-sub">
            4s: {nonStrikerRow?.fours ?? 0} • 6s: {nonStrikerRow?.sixes ?? 0} • SR:{' '}
            {nonStrikerRow ? nonStrikerRow.strikeRate.toFixed(1) : '0.0'}
          </div>
        </div>

        <div className="crease-card bowler-card">
          <div className="cc-top">
            <span className="cc-name">
              <span className="bowler-tag">BOWL</span> {scorecard.currentBowler}
            </span>
            <span className="cc-score">
              <strong>
                {bowlerRow ? `${bowlerRow.wickets}-${bowlerRow.runsConceded}` : '0-0'}
              </strong>
              <span className="cc-balls">({bowlerRow?.overs ?? '0.0'})</span>
            </span>
          </div>
          <div className="cc-sub">
            Econ: {bowlerRow ? bowlerRow.economy.toFixed(2) : '0.00'} • M:{' '}
            {bowlerRow?.maidens ?? 0}
          </div>
        </div>
      </div>

      {/* CREX Recent Balls Ribbon (grouped by over with dividers) */}
      <div className="crex-ribbon" aria-label="Recent deliveries by over">
        <span className="ribbon-label">RECENT</span>
        <div className="ribbon-scroll">
          {ribbon.length === 0 ? (
            <span className="over-empty">Waiting for first delivery…</span>
          ) : (
            ribbon.map((g, gi) => (
              <div key={g.key} className="ribbon-group">
                {gi > 0 && <span className="ribbon-divider" aria-hidden="true" />}
                <span className="ribbon-over">Ov {g.over}</span>
                {g.outcomes.map((o, oi) => (
                  <span
                    key={`${g.key}-${oi}`}
                    className={`ball-pill sm ${outcomeClass(o)}`}
                    aria-label={outcomeLabel(o)}
                  >
                    {o}
                  </span>
                ))}
                <span className="ribbon-runs">={g.runs}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Latest AI commentary ticker */}
      {latestBall && (
        <div
          className={`ticker-bar ${
            latestBall.isWicket
              ? 'ticker-wicket'
              : latestBall.outcome === '6'
                ? 'ticker-six'
                : latestBall.outcome === '4'
                  ? 'ticker-four'
                  : ''
          }`}
          aria-live="polite"
        >
          <span className="ticker-badge">{latestBall.overBall}</span>
          <p className="ticker-text">
            {latestBall.commentary ||
              `${latestBall.bowler} to ${latestBall.batter} — ${outcomeLabel(latestBall.outcome)}.`}
          </p>
        </div>
      )}
      </div>
    </section>
  );
}
