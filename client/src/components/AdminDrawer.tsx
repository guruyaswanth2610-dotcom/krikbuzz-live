import { Pause, Play, RotateCcw, Shield, X } from 'lucide-react';
import { useState } from 'react';
import type { BallOutcome } from '../types';

interface Props {
  paused: boolean;
  onSimulate: (body: {
    outcome?: BallOutcome;
    count?: number;
    action?: 'step' | 'pause' | 'resume' | 'reset';
  }) => Promise<void>;
  onClose: () => void;
}

const OUTCOMES: BallOutcome[] = ['0', '1', '2', '3', '4', '6', 'W', 'Wd', 'Nb'];

export function AdminDrawer({ paused, onSimulate, onClose }: Props) {
  const [busy, setBusy] = useState(false);

  const run = async (body: Parameters<Props['onSimulate']>[0]) => {
    setBusy(true);
    try {
      await onSimulate(body);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-bar" role="region" aria-label="Admin simulator controls">
      <div className="admin-bar-head">
        <span className="admin-bar-title">
          <Shield size={14} /> Admin Simulator
        </span>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="Hide admin controls"
        >
          <X size={15} />
        </button>
      </div>

      <div className="admin-controls">
        <button
          type="button"
          className="admin-btn"
          disabled={busy}
          onClick={() => void run({ action: paused ? 'resume' : 'pause' })}
        >
          {paused ? <Play size={13} /> : <Pause size={13} />}
          {paused ? 'Resume' : 'Pause'}
        </button>

        <button
          type="button"
          className="admin-btn"
          disabled={busy}
          onClick={() => void run({ count: 6 })}
        >
          +6 Balls
        </button>

        <button
          type="button"
          className="admin-btn"
          disabled={busy}
          onClick={() => void run({ action: 'reset' })}
        >
          <RotateCcw size={13} /> Reset Cycle
        </button>

        <div className="admin-outcomes">
          {OUTCOMES.map((o) => (
            <button
              key={o}
              type="button"
              className={`admin-outcome-btn ${o === 'W' ? 'danger' : o === '6' ? 'six' : o === '4' ? 'four' : ''}`}
              disabled={busy}
              onClick={() => void run({ outcome: o })}
            >
              {o}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
