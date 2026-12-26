import type { IncomingMessage } from 'node:http';
import type { Server as HttpServer } from 'node:http';
import net from 'node:net';
import { URL } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { config } from './config';
import { computeScorecard } from './cricket';
import type { Database } from './db';
import type { WsBallEvent, WsMessage } from './types';

interface ClientState {
  ws: WebSocket;
  matchId: string;
  replaying: boolean;
  lastSentSeq: number;
  pendingLive: WsMessage[];
}

/**
 * Lightweight zero-dependency Redis RESP Pub/Sub bridge (G1).
 * Connects only when REDIS_URL is configured (e.g. redis://redis:6379).
 */
class RedisPubSubBridge {
  private readonly host: string;
  private readonly port: number;
  private readonly channel = 'krikbuzz:match_events';
  private pubSocket: net.Socket | null = null;
  private subSocket: net.Socket | null = null;
  private buffer = '';
  private onMessage: (msg: { origin: string; matchId: string; event: WsMessage }) => void;

  constructor(
    redisUrl: string,
    onMessage: (msg: { origin: string; matchId: string; event: WsMessage }) => void,
  ) {
    const parsed = new URL(redisUrl);
    this.host = parsed.hostname || '127.0.0.1';
    this.port = Number(parsed.port || 6379);
    this.onMessage = onMessage;
  }

  private encodeCommand(args: string[]): string {
    let out = `*${args.length}\r\n`;
    for (const arg of args) {
      const len = Buffer.byteLength(arg, 'utf8');
      out += `$${len}\r\n${arg}\r\n`;
    }
    return out;
  }

  connect(): void {
    this.pubSocket = net.createConnection({ host: this.host, port: this.port });
    this.pubSocket.on('error', (err) => {
      console.warn('[redis-pub] connection error:', err.message);
    });

    this.subSocket = net.createConnection({ host: this.host, port: this.port }, () => {
      this.subSocket?.write(this.encodeCommand(['SUBSCRIBE', this.channel]));
      console.log(`[redis] subscribed to ${this.channel} at ${this.host}:${this.port}`);
    });
    this.subSocket.on('error', (err) => {
      console.warn('[redis-sub] connection error:', err.message);
    });
    this.subSocket.on('data', (chunk) => {
      this.buffer += chunk.toString('utf8');
      this.drainBuffer();
    });
  }

  private drainBuffer(): void {
    // Parse simple RESP pub/sub message arrays:
    // *3\r\n$7\r\nmessage\r\n$<len>\r\n<channel>\r\n$<len>\r\n<payload>\r\n
    while (this.buffer.length > 0) {
      if (!this.buffer.startsWith('*')) {
        const idx = this.buffer.indexOf('\r\n');
        if (idx === -1) return;
        this.buffer = this.buffer.slice(idx + 2);
        continue;
      }
      const headerEnd = this.buffer.indexOf('\r\n');
      if (headerEnd === -1) return;
      const count = Number(this.buffer.slice(1, headerEnd));
      if (!Number.isFinite(count) || count <= 0) {
        this.buffer = this.buffer.slice(headerEnd + 2);
        continue;
      }
      let cursor = headerEnd + 2;
      const items: string[] = [];
      let incomplete = false;
      for (let i = 0; i < count; i++) {
        const typeChar = this.buffer[cursor];
        if (!typeChar) {
          incomplete = true;
          break;
        }
        const lineEnd = this.buffer.indexOf('\r\n', cursor);
        if (lineEnd === -1) {
          incomplete = true;
          break;
        }
        if (typeChar === '$') {
          const len = Number(this.buffer.slice(cursor + 1, lineEnd));
          const dataStart = lineEnd + 2;
          const dataEnd = dataStart + len;
          if (this.buffer.length < dataEnd + 2) {
            incomplete = true;
            break;
          }
          items.push(this.buffer.slice(dataStart, dataEnd));
          cursor = dataEnd + 2;
        } else {
          items.push(this.buffer.slice(cursor + 1, lineEnd));
          cursor = lineEnd + 2;
        }
      }
      if (incomplete) return;
      this.buffer = this.buffer.slice(cursor);

      if (items[0] === 'message' && items[2]) {
        try {
          const parsed = JSON.parse(items[2]) as {
            origin: string;
            matchId: string;
            event: WsMessage;
          };
          this.onMessage(parsed);
        } catch {
          // ignore malformed payload
        }
      }
    }
  }

  publish(matchId: string, event: WsMessage): void {
    if (!this.pubSocket || this.pubSocket.destroyed) return;
    const payload = JSON.stringify({
      origin: config.instanceId,
      matchId,
      event,
    });
    this.pubSocket.write(this.encodeCommand(['PUBLISH', this.channel, payload]));
  }

  close(): void {
    this.pubSocket?.destroy();
    this.subSocket?.destroy();
  }
}

export class MatchHub {
  private readonly db: Database;
  private wss: WebSocketServer | null = null;
  private readonly rooms = new Map<string, Set<ClientState>>();
  private readonly redisBridge: RedisPubSubBridge | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;

  constructor(db: Database) {
    this.db = db;
    if (config.redisUrl) {
      this.redisBridge = new RedisPubSubBridge(config.redisUrl, (msg) => {
        if (msg.origin === config.instanceId) return;
        this.deliverLocal(msg.matchId, msg.event);
      });
      this.redisBridge.connect();
    }
  }

  attach(server: HttpServer): void {
    this.wss = new WebSocketServer({ server, path: '/ws' });
    this.wss.on('connection', (ws, req) => this.handleConnection(ws, req));

    // Periodic ping keeps dead sockets pruned promptly
    this.heartbeatTimer = setInterval(() => {
      if (!this.wss) return;
      for (const ws of this.wss.clients) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.ping();
        }
      }
    }, 30_000);
    this.heartbeatTimer.unref?.();
  }

  private handleConnection(ws: WebSocket, req: IncomingMessage): void {
    const reqUrl = new URL(req.url || '/ws', 'http://localhost');
    const matchId = reqUrl.searchParams.get('matchId') || 'demo';
    const sinceRaw = reqUrl.searchParams.get('since');
    const since =
      sinceRaw !== null && sinceRaw !== '' && Number.isFinite(Number(sinceRaw))
        ? Math.max(0, Math.floor(Number(sinceRaw)))
        : null;

    const match = this.db.getMatch(matchId);
    if (!match) {
      ws.send(JSON.stringify({ type: 'error', error: 'Match not found' }));
      ws.close(1008, 'Match not found');
      return;
    }

    const lastSeq = this.db.getLastSeq(matchId);
    const effectiveSince = since === null ? lastSeq : since;

    // 1. Register client immediately in `replaying` mode so NO live ball is ever lost during replay!
    const state: ClientState = {
      ws,
      matchId,
      replaying: true,
      lastSentSeq: effectiveSince,
      pendingLive: [],
    };
    let room = this.rooms.get(matchId);
    if (!room) {
      room = new Set();
      this.rooms.set(matchId, room);
    }
    room.add(state);

    ws.on('close', () => {
      const r = this.rooms.get(matchId);
      if (r) {
        r.delete(state);
        if (r.size === 0) this.rooms.delete(matchId);
      }
    });
    ws.on('error', () => {
      ws.close();
    });

    // 2. Send connected handshake
    this.safeSend(ws, {
      type: 'connected',
      matchId,
      since: effectiveSince,
      lastSeq,
      instanceId: config.instanceId,
    });

    // 3. Replay all missed balls strictly in ascending seq order BEFORE live ones
    const missedBalls =
      since !== null ? this.db.getBallsSince(matchId, effectiveSince, 1000) : [];

    if (missedBalls.length > 0) {
      const cycleCache = new Map<number, ReturnType<typeof computeScorecard>>();
      for (const ball of missedBalls) {
        let cycleScorecard = cycleCache.get(ball.cycle);
        if (!cycleScorecard) {
          const allCycle = this.db.getCycleBalls(matchId, ball.cycle);
          const summaries = this.db.getInningsSummaries(matchId, ball.cycle);
          cycleScorecard = computeScorecard(match, allCycle, summaries);
          cycleCache.set(ball.cycle, cycleScorecard);
        }
        const event: WsBallEvent = {
          type: 'ball',
          matchId,
          cycle: ball.cycle,
          seq: ball.seq,
          replayed: true,
          innings: ball.innings,
          over: ball.over,
          ballInOver: ball.ballInOver,
          overBall: ball.overBall,
          batter: ball.batter,
          bowler: ball.bowler,
          runsBat: ball.runsBat,
          extras: ball.extras,
          extraType: ball.extraType,
          totalRuns: ball.totalRuns,
          isLegal: ball.isLegal,
          isWicket: ball.isWicket,
          outcome: ball.outcome,
          commentary: ball.commentary,
          createdAt: ball.createdAt,
          ball,
          scorecard: cycleScorecard,
        };
        if (ball.seq > state.lastSentSeq) {
          this.safeSend(ws, event);
          state.lastSentSeq = ball.seq;
        }
      }
    }

    // 4. Flush any live events queued while replaying (deduplicated!)
    for (const queued of state.pendingLive) {
      if (queued.type === 'ball') {
        if (queued.seq <= state.lastSentSeq) continue;
        state.lastSentSeq = queued.seq;
      }
      this.safeSend(ws, queued);
    }
    state.pendingLive = [];
    state.replaying = false;

    this.safeSend(ws, {
      type: 'replay_complete',
      matchId,
      replayedCount: missedBalls.length,
      lastSeq: state.lastSentSeq,
    });
  }

  private safeSend(ws: WebSocket, payload: WsMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(payload));
      } catch {
        // Ignore transient write failures; socket close handler cleans up
      }
    }
  }

  private deliverLocal(matchId: string, event: WsMessage): void {
    const room = this.rooms.get(matchId);
    if (!room || room.size === 0) return;

    const serialized = JSON.stringify(event);
    for (const client of room) {
      if (client.replaying) {
        client.pendingLive.push(event);
        continue;
      }
      if (event.type === 'ball') {
        if (event.seq <= client.lastSentSeq) continue;
        client.lastSentSeq = event.seq;
      }
      if (client.ws.readyState === WebSocket.OPEN) {
        try {
          client.ws.send(serialized);
        } catch {
          // ignore
        }
      }
    }
  }

  broadcast(matchId: string, event: WsMessage): void {
    this.deliverLocal(matchId, event);
    this.redisBridge?.publish(matchId, event);
  }

  getClientCount(matchId?: string): number {
    if (matchId) return this.rooms.get(matchId)?.size || 0;
    let total = 0;
    for (const room of this.rooms.values()) total += room.size;
    return total;
  }

  close(): void {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.redisBridge?.close();
    this.wss?.close();
  }
}
