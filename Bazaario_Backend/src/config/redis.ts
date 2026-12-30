import Redis, { RedisOptions } from 'ioredis';
import { env } from './env';
import { logger } from './logger';

const isTls = env.REDIS_URL.startsWith('rediss://');
const isLocalDefault =
  env.REDIS_URL === 'redis://localhost:6379' || env.REDIS_URL === 'redis://127.0.0.1:6379';

const redisOptions: RedisOptions = {
  maxRetriesPerRequest: 2,
  enableReadyCheck: true,
  lazyConnect: true,
  retryStrategy: (times) => {
    // Stop aggressive retries in local dev when Redis is not running
    if (isLocalDefault && times > 2) return null;
    if (times > 5) return null;
    return Math.min(times * 250, 2000);
  },
  ...(env.REDIS_PASSWORD ? { password: env.REDIS_PASSWORD } : {}),
  ...(isTls ? { tls: { rejectUnauthorized: env.REDIS_TLS_REJECT_UNAUTHORIZED !== 'false' } } : {}),
};

export const redis = new Redis(env.REDIS_URL, redisOptions);

let redisConnected = false;
let warnedOffline = false;

redis.on('ready', () => {
  redisConnected = true;
  warnedOffline = false;
  logger.info('✅ Redis connected');
});

redis.on('close', () => {
  redisConnected = false;
});

redis.on('error', (err) => {
  redisConnected = false;
  if (!warnedOffline) {
    warnedOffline = true;
    logger.warn('Redis unavailable — using in-memory fallback for sessions/OTP/cache', {
      error: err.message,
    });
  }
});

const isServerless = Boolean(process.env.VERCEL);

// Trigger initial connection non-blockingly (skip localhost Redis on Vercel serverless)
if (!(isServerless && isLocalDefault)) {
  redis.connect().catch(() => {
    // Handled by error listener & in-memory fallback
  });
} else {
  logger.warn('Vercel serverless without remote REDIS_URL — using in-memory fallback');
}

export function isRedisReady(): boolean {
  return redisConnected && redis.status === 'ready';
}

// ── In-memory TTL fallback (dev/resilience when Redis is offline) ────────────
interface MemoryEntry {
  value: string;
  expiresAt: number | null;
}

const memoryStore = new Map<string, MemoryEntry>();

function memGet(key: string): string | null {
  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (entry.expiresAt !== null && Date.now() > entry.expiresAt) {
    memoryStore.delete(key);
    return null;
  }
  return entry.value;
}

function memSet(key: string, value: string, ttlSeconds?: number): void {
  memoryStore.set(key, {
    value,
    expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
  });
}

function memDel(key: string): void {
  memoryStore.delete(key);
}

export async function kvGet(key: string): Promise<string | null> {
  if (isRedisReady()) {
    try {
      return await redis.get(key);
    } catch {
      // fall back
    }
  }
  return memGet(key);
}

export async function kvSet(key: string, value: string, ttlSeconds?: number): Promise<void> {
  if (isRedisReady()) {
    try {
      if (ttlSeconds) {
        await redis.setex(key, ttlSeconds, value);
      } else {
        await redis.set(key, value);
      }
      return;
    } catch {
      // fall back
    }
  }
  memSet(key, value, ttlSeconds);
}

export async function kvDel(key: string): Promise<void> {
  if (isRedisReady()) {
    try {
      await redis.del(key);
    } catch {
      // ignore
    }
  }
  memDel(key);
}

export async function kvIncr(key: string, ttlSeconds: number): Promise<number> {
  if (isRedisReady()) {
    try {
      const current = await redis.incr(key);
      if (current === 1) await redis.expire(key, ttlSeconds);
      return current;
    } catch {
      // fall back
    }
  }
  const existing = memGet(key);
  const next = existing ? Number(existing) + 1 : 1;
  const existingEntry = memoryStore.get(key);
  memoryStore.set(key, {
    value: String(next),
    expiresAt: existingEntry?.expiresAt ?? Date.now() + ttlSeconds * 1000,
  });
  return next;
}

// Helper: get with JSON parse
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const val = await kvGet(key);
    if (!val) return null;
    return JSON.parse(val) as T;
  } catch {
    return null;
  }
}

// Helper: set with JSON stringify + optional TTL (seconds)
export async function cacheSet(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
  try {
    await kvSet(key, JSON.stringify(value), ttlSeconds);
  } catch (err) {
    logger.warn('Cache set failed', { key, error: (err as Error).message });
  }
}

export async function cacheDel(key: string): Promise<void> {
  await kvDel(key);
}
