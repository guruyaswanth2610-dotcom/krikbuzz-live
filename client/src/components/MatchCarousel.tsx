import { Radio } from 'lucide-react';
import type { MatchInfo, Scorecard } from '../types';
import { TeamFlag } from './TeamFlag';

interface Props {
  matches: MatchInfo[];
  selectedMatchId: string;
  liveScorecard: Scorecard | null;
  activePage: 'live' | 'matches' | 'leagues';
  onSelectLiveMatch: (matchId: string) => void;
  onOpenMatches: () => void;
}

function shortTime(iso?: string | null): string {
  if (!iso) return 'Upcoming';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Upcoming';
  return d.toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function MatchCarousel({
  matches,
  selectedMatchId,
  liveScorecard,
  activePage,
  onSelectLiveMatch,
  onOpenMatches,
}: Props) {
  if (matches.length === 0) return null;

  // Show Live first, then upcoming ICC/KPL, then completed results
  const ordered = [...matches].sort((a, b) => {
    const score = (m: MatchInfo) =>
      m.id === 'demo' || m.status === 'live' || m.status === 'innings_break'
        ? 0
        : m.status === 'upcoming'
          ? m.category === 'icc'
            ? 1
            : 2
          : m.category === 'icc'
            ? 3
            : 4;
    return score(a) - score(b);
  });

  return (
    <div className="match-carousel" role="region" aria-label="Match ticker">
      <div className="carousel-track">
        {ordered.slice(0, 12).map((m) => {
          const isLive =
            m.isDemo || m.status === 'live' || m.status === 'innings_break';
          const isCompleted = m.status === 'completed' && !isLive;
          const sc = isLive
            ? m.id === selectedMatchId && liveScorecard
              ? liveScorecard
              : m.scorecard
            : null;
          const active = isLive && m.id === selectedMatchId && activePage === 'live';

          return (
            <button
              key={m.id}
              type="button"
              className={`strip-card ${isLive ? 'strip-live' : ''} ${active ? 'strip-active' : ''}`}
              onClick={() => (isLive ? onSelectLiveMatch(m.id) : onOpenMatches())}
            >
              <div className="strip-head">
                <span className="strip-series">
                  {m.format || 'T20'} • {m.leagueCode || (m.category === 'icc' ? 'ICC' : 'KPL')}
                </span>
                {isLive ? (
                  <span className="strip-status-live">
                    <Radio size={9} className="pulse-icon" /> LIVE
                  </span>
                ) : isCompleted ? (
                  <span className="strip-status-done">RESULT</span>
                ) : (
                  <span className="strip-status-up">UPCOMING</span>
                )}
              </div>

              <div className="strip-row">
                <span className="strip-team">
                  <TeamFlag code={m.teamAFlag} fallbackShort={m.teamAShort} size="sm" />
                  <strong>{m.teamAShort}</strong>
                </span>
                <span className="strip-score">
                  {isLive && sc?.innings[0]
                    ? `${sc.innings[0].runs}-${sc.innings[0].wickets} (${sc.innings[0].overs})`
                    : m.teamAScore?.split(' ')[0] ?? '—'}
                </span>
              </div>

              <div className="strip-row">
                <span className="strip-team">
                  <TeamFlag code={m.teamBFlag} fallbackShort={m.teamBShort} size="sm" />
                  <strong>{m.teamBShort}</strong>
                </span>
                <span className="strip-score">
                  {isLive && sc?.innings[1]
                    ? `${sc.innings[1].runs}-${sc.innings[1].wickets} (${sc.innings[1].overs})`
                    : m.teamBScore?.split(' ')[0] ?? '—'}
                </span>
              </div>

              <div className="strip-foot">
                {isLive && sc
                  ? sc.resultText ||
                    (sc.runsNeeded !== null
                      ? `${sc.battingTeamShort} need ${sc.runsNeeded} off ${sc.ballsRemaining}b`
                      : `CRR ${sc.runRate.toFixed(2)}`)
                  : isCompleted
                    ? m.resultText || 'Completed'
                    : shortTime(m.startTime)}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
