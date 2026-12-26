import fs from 'node:fs';
import path from 'node:path';

function loadDotEnv(): void {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '..', '.env'),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
    break;
  }
}

loadDotEnv();

export type LlmProvider = 'gemini' | 'groq' | 'openai' | 'local';

function detectProvider(): LlmProvider {
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.GROQ_API_KEY) return 'groq';
  if (process.env.OPENAI_API_KEY) return 'openai';
  return 'local';
}

export const config = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret:
    process.env.JWT_SECRET ||
    'krikbuzz-live-dev-secret-change-in-production-9f4c2a',
  jwtTtlSeconds: 60 * 60 * 24 * 7, // 7 days
  dbPath:
    process.env.DB_PATH ||
    path.resolve(process.cwd(), 'data', 'krikbuzz.sqlite'),
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@krikbuzz.live').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'admin123',
  adminName: process.env.ADMIN_NAME || 'Match Admin',
  demoEnabled: process.env.DEMO_ENABLED !== 'false',
  demoBallIntervalMs: Number(process.env.DEMO_BALL_INTERVAL_MS || 2500),
  demoOvers: Number(process.env.DEMO_OVERS || 6),
  demoRestartDelayMs: Number(process.env.DEMO_RESTART_DELAY_MS || 8000),
  redisUrl: process.env.REDIS_URL || '',
  instanceId: process.env.INSTANCE_ID || `instance-${process.pid}`,
  llmProvider: detectProvider(),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiBaseUrl: (
    process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
  ).replace(/\/+$/, ''),
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  chatRateLimitMax: 5,
  chatRateLimitWindowMs: 10_000,
};
