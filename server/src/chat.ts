import { moderateChatMessage } from './ai';
import { config } from './config';
import type { Database } from './db';
import type { MatchHub } from './hub';
import type { ChatMessageRecord, UserPublic } from './types';

export class SlidingWindowRateLimiter {
  private readonly max: number;
  private readonly windowMs: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(max: number, windowMs: number) {
    this.max = max;
    this.windowMs = windowMs;
  }

  check(key: string, now = Date.now()): {
    allowed: boolean;
    remaining: number;
    retryAfterMs: number;
  } {
    const cutoff = now - this.windowMs;
    const timestamps = (this.buckets.get(key) || []).filter((ts) => ts > cutoff);
    if (timestamps.length >= this.max) {
      const oldest = timestamps[0];
      const retryAfterMs = Math.max(100, oldest + this.windowMs - now);
      this.buckets.set(key, timestamps);
      return { allowed: false, remaining: 0, retryAfterMs };
    }
    timestamps.push(now);
    this.buckets.set(key, timestamps);
    return {
      allowed: true,
      remaining: Math.max(0, this.max - timestamps.length),
      retryAfterMs: 0,
    };
  }
}

export interface PostChatResult {
  ok: boolean;
  status: number;
  error?: string;
  reason?: string;
  moderated?: boolean;
  retryAfterSeconds?: number;
  message?: ChatMessageRecord;
}

export async function postChatMessage(
  db: Database,
  hub: MatchHub,
  limiter: SlidingWindowRateLimiter,
  matchId: string,
  user: UserPublic,
  rawText: unknown,
): Promise<PostChatResult> {
  const match = db.getMatch(matchId);
  if (!match) {
    return { ok: false, status: 404, error: 'Match not found' };
  }

  if (typeof rawText !== 'string') {
    return { ok: false, status: 400, error: 'Message text is required' };
  }
  const text = rawText.trim();
  if (!text) {
    return { ok: false, status: 400, error: 'Message cannot be empty' };
  }
  if (text.length > 400) {
    return {
      ok: false,
      status: 400,
      error: 'Message must be 400 characters or fewer',
    };
  }

  // Rate limit: 5 messages per 10 seconds per user
  const rl = limiter.check(`${matchId}:${user.id}`);
  if (!rl.allowed) {
    return {
      ok: false,
      status: 429,
      error: `Rate limit exceeded (${config.chatRateLimitMax} messages per ${
        config.chatRateLimitWindowMs / 1000
      }s). Please wait before sending again.`,
      retryAfterSeconds: Math.ceil(rl.retryAfterMs / 1000),
    };
  }

  // AI moderation (blocks abuse with HTTP 422)
  const mod = await moderateChatMessage(text);
  if (!mod.allowed) {
    return {
      ok: false,
      status: 422,
      error: 'Message blocked by AI moderation',
      reason: mod.reason || 'Content violates community guidelines.',
      moderated: true,
    };
  }

  const message = db.insertChatMessage({
    matchId,
    userId: user.id,
    userName: user.name,
    userRole: user.role,
    text,
  });

  hub.broadcast(matchId, {
    type: 'chat',
    matchId,
    message,
  });

  return { ok: true, status: 201, message };
}
