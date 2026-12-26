import { CheckCircle2, Lock, Trophy } from 'lucide-react';
import { useState } from 'react';
import { ApiError } from '../api';
import type { Bucket, LeaderboardEntry, Prediction, Scorecard, User } from '../types';

interface Props {
  scorecard: Scorecard;
  user: User | null;
  predictions: Prediction[];
  leaderboard: LeaderboardEntry[];
  onPredict: (innings: 1 | 2, over: number, bucket: Bucket) => Promise<void>;
  onOpenAuth: () => void;
}

const BUCKETS: Array<{ value: Bucket; label: string; hint: string }> = [
  { value: '0-5', label: '0–5 runs', hint: 'Tight over' },
  { value: '6-10', label: '6–10 runs', hint: 'Steady over' },
  { value: '11+', label: '11+ runs', hint: 'Big over' },
];

export function PredictionsPanel({
  scorecard,
  user,
  predictions,
  leaderboard,
  onPredict,
  onOpenAuth,
}: Props) {
  const [submitting, setSubmitting] = useState<Bucket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const openTarget = scorecard.nextOpenOver;
  const existingForOpen = openTarget
    ? predictions.find(
        (p) =>
          p.cycle === scorecard.cycle &&
          p.innings === openTarget.innings &&
          p.over === openTarget.over,
      )
    : undefined;

  const handlePick = async (bucket: Bucket) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!openTarget) return;
    setSubmitting(bucket);
    setError(null);
    setSuccess(null);
    try {
      await onPredict(openTarget.innings, openTarget.over, bucket);
      setSuccess(
        `Locked in "${bucket}" for Innings ${openTarget.innings}, Over ${openTarget.over}!`,
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not submit prediction. Please try again.',
      );
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="panel-body">
      <div className="predict-card">
        <div className="predict-header">
          <div>
            <h3>Over Run Predictor</h3>
            <p className="muted-sm">
              +10 pts exact bucket • +3 pts adjacent bucket
            </p>
          </div>
          {openTarget ? (
            <span className="open-badge">
              INN {openTarget.innings} • OV {openTarget.over}
            </span>
          ) : (
            <span className="locked-badge">
              <Lock size={12} /> Closed
            </span>
          )}
        </div>

        {!openTarget ? (
          <div className="muted-box">
            No upcoming overs left in this cycle. Next match starts shortly!
          </div>
        ) : existingForOpen ? (
          <div className="picked-box">
            <CheckCircle2 size={18} />
            <div>
              <strong>
                You picked {existingForOpen.bucket} runs for Innings{' '}
                {openTarget.innings}, Over {openTarget.over}
              </strong>
              <p className="muted-sm">
                One prediction per over. Points score automatically when the over ends.
              </p>
            </div>
          </div>
        ) : (
          <>
            <p className="predict-prompt">
              How many runs in{' '}
              <strong>
                Innings {openTarget.innings}, Over {openTarget.over}
              </strong>
              ? Locks on the first ball!
            </p>
            <div className="bucket-grid">
              {BUCKETS.map((b) => (
                <button
                  key={b.value}
                  type="button"
                  className="bucket-btn"
                  disabled={submitting !== null}
                  onClick={() => void handlePick(b.value)}
                >
                  <span className="bucket-val">{b.label}</span>
                  <span className="bucket-hint">
                    {submitting === b.value ? 'Saving…' : b.hint}
                  </span>
                </button>
              ))}
            </div>
            {!user && (
              <p className="muted-sm center">
                <button type="button" className="link-btn" onClick={onOpenAuth}>
                  Sign in
                </button>{' '}
                to place predictions & climb the leaderboard.
              </p>
            )}
          </>
        )}

        {error && (
          <div className="alert-box alert-error" role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className="alert-box alert-ok" role="status">
            {success}
          </div>
        )}
      </div>

      {user && predictions.length > 0 && (
        <div className="mini-section">
          <div className="sub-label">Your predictions</div>
          <div className="pred-list">
            {predictions.slice(0, 6).map((p) => (
              <div key={p.id} className="pred-row">
                <span>
                  C{p.cycle} • I{p.innings} Ov {p.over}: <strong>{p.bucket}</strong>
                </span>
                {p.status === 'pending' ? (
                  <span className="mini-tag tag-pending">pending</span>
                ) : (
                  <span
                    className={`mini-tag ${
                      p.points === 10
                        ? 'tag-exact'
                        : p.points === 3
                          ? 'tag-close'
                          : 'tag-miss'
                    }`}
                  >
                    {p.actualRuns}r ({p.actualBucket}) • +{p.points}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mini-section">
        <div className="section-title-row">
          <Trophy size={16} className="gold-icon" />
          <h4>Live Leaderboard</h4>
        </div>

        {leaderboard.length === 0 ? (
          <div className="empty-state sm">
            No predictions yet — be the first on the board!
          </div>
        ) : (
          <ol className="leaderboard-list" aria-label="Prediction leaderboard">
            {leaderboard.map((entry) => (
              <li
                key={entry.userId}
                className={`lb-row ${user?.id === entry.userId ? 'lb-me' : ''}`}
              >
                <span className={`lb-rank rank-${entry.rank}`}>
                  #{entry.rank}
                </span>
                <div className="lb-info">
                  <span className="lb-name">{entry.name}</span>
                  <span className="lb-sub">
                    {entry.exactHits} exact • {entry.closeHits} close •{' '}
                    {entry.totalPredictions} picks
                  </span>
                </div>
                <span className="lb-pts">{entry.points} pts</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
