import { useEffect, useRef, useState } from 'react';
import type {
  BallRecord,
  Bucket,
  ChatMessage,
  InningsSummary,
  LeaderboardEntry,
  Scorecard,
} from './types';

export type ConnectionState = 'connecting' | 'live' | 'syncing' | 'reconnecting' | 'offline';

interface Handlers {
  onBall: (ball: BallRecord, scorecard: Scorecard, replayed: boolean) => void;
  onCommentary: (seq: number, commentary: string, source: string) => void;
  onChat: (message: ChatMessage) => void;
  onLeaderboard: (leaderboard: LeaderboardEntry[]) => void;
  onPredictionScored: (evt: {
    innings: 1 | 2;
    over: number;
    actualRuns: number;
    winningBucket: Bucket;
  }) => void;
  onInningsSummary: (summary: InningsSummary) => void;
  onMatchReset: (cycle: number, scorecard: Scorecard) => void;
}

export function useMatchSocket(
  matchId: string,
  lastSeqRef: React.MutableRefObject<number>,
  ready: boolean,
  handlers: Handlers,
) {
  const [status, setStatus] = useState<ConnectionState>('connecting');
  const [replayedCount, setReplayedCount] = useState(0);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!ready) return;

    let disposed = false;
    let ws: WebSocket | null = null;
    let retryTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      if (disposed) return;
      if (!navigator.onLine) {
        setStatus('offline');
        return;
      }

      const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
      const wsBase = apiBase
        ? apiBase.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:')
        : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`;
      const since = lastSeqRef.current || 0;
      const url = `${wsBase}/ws?matchId=${encodeURIComponent(
        matchId,
      )}&since=${since}`;

      setStatus(attempt === 0 ? 'connecting' : 'reconnecting');
      ws = new WebSocket(url);

      ws.onopen = () => {
        attempt = 0;
        setStatus('syncing');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as Record<string, unknown>;
          switch (msg.type) {
            case 'replay_complete': {
              const count = Number(msg.replayedCount || 0);
              if (count > 0) setReplayedCount(count);
              setStatus('live');
              break;
            }
            case 'ball': {
              const seq = Number(msg.seq || 0);
              if (seq > lastSeqRef.current) lastSeqRef.current = seq;
              handlersRef.current.onBall(
                msg.ball as BallRecord,
                msg.scorecard as Scorecard,
                Boolean(msg.replayed),
              );
              break;
            }
            case 'commentary':
              handlersRef.current.onCommentary(
                Number(msg.seq),
                String(msg.commentary),
                String(msg.source || ''),
              );
              break;
            case 'chat':
              handlersRef.current.onChat(msg.message as ChatMessage);
              break;
            case 'leaderboard':
              handlersRef.current.onLeaderboard(
                msg.leaderboard as LeaderboardEntry[],
              );
              break;
            case 'prediction_scored':
              handlersRef.current.onPredictionScored({
                innings: Number(msg.innings) as 1 | 2,
                over: Number(msg.over),
                actualRuns: Number(msg.actualRuns),
                winningBucket: msg.winningBucket as Bucket,
              });
              break;
            case 'innings_summary':
              handlersRef.current.onInningsSummary(
                msg.summary as InningsSummary,
              );
              break;
            case 'match_reset':
              handlersRef.current.onMatchReset(
                Number(msg.cycle),
                msg.scorecard as Scorecard,
              );
              break;
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        attempt += 1;
        setStatus(navigator.onLine ? 'reconnecting' : 'offline');
        const delay = Math.min(5000, 400 * Math.pow(1.6, attempt));
        retryTimer = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    const handleOnline = () => {
      if (ws?.readyState !== WebSocket.OPEN) {
        if (retryTimer) clearTimeout(retryTimer);
        connect();
      }
    };
    const handleOffline = () => {
      setStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    connect();

    return () => {
      disposed = true;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (retryTimer) clearTimeout(retryTimer);
      ws?.close();
    };
  }, [matchId, ready, lastSeqRef]);

  return { status, replayedCount };
}
