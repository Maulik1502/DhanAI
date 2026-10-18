import { Redis } from '@upstash/redis';

export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export const TTL = {
  USER_CONTEXT: 300, DASHBOARD: 900, MARKET_SNAPSHOT: 900,
  STOCK_PRICE: 900, MF_NAV: 14400, FD_RATES: 604800,
  BOND_YIELDS: 86400, NEWS: 7200, AI_SUGGESTION: 3600, RATE_LIMIT: 86400,
  INSURANCE_DEALS: 1296000, // 15 days (15 * 86400)
  EMERGENCY_DEALS: 1296000, // 15 days
};

export const CacheKey = {
  userContext: (uid: string) => 'ctx:' + uid,
  dashboard:   (uid: string) => 'dash:' + uid,
  marketSnapshot: () => 'market:snapshot',
  mfNav:       (code: string) => 'mf:' + code,
  mfTopFunds:  (cat: string)  => 'mf:top:' + cat,
  fdRates:     () => 'fd:rates',
  bondYields:  () => 'bond:yields',
  stockPrice:  (sym: string)  => 'stock:' + sym,
  news:        () => 'news:market',
  insuranceDeals: (category = 'all') => 'insurance:deals:' + category,
  emergencyDeals: (category = 'all') => 'emergency:deals:' + category,
  portfolioCheck:(uid: string) => 'portfolio:check:' + uid,
  goalCheck:   (uid: string) => 'goal:check:' + uid,
  corpusCheck: (uid: string) => 'corpus:check:' + uid,
  insuranceCopilot: (uid: string) => 'insurance:copilot:' + uid,
  insuranceCopilotConfig: () => 'insurance:copilot:config',
  aiSuggestion:(uid: string, type: string) => 'ai:' + uid + ':' + type,
  rateLimit:   (uid: string, action: string) => 'rl:' + uid + ':' + action,
};

export async function cached<T>(key: string, fetcher: () => Promise<T>, ttl: number): Promise<T> {
  try { const hit = await redis.get<T>(key); if (hit !== null) return hit; } catch {}
  const fresh = await fetcher();
  try { await redis.setex(key, ttl, JSON.stringify(fresh)); } catch {}
  return fresh;
}

export async function invalidateUser(userId: string): Promise<void> {
  await Promise.allSettled([redis.del(CacheKey.userContext(userId)), redis.del(CacheKey.dashboard(userId))]);
}

import { db } from '@/lib/db';

type RateLimitRecord = {
  count: number;
  resetAt: number;
};

// Global in-memory fallback for hot resilience
declare global {
  var __rateLimitMemory: Map<string, RateLimitRecord> | undefined;
}
const memoryRateLimits = globalThis.__rateLimitMemory ?? new Map<string, RateLimitRecord>();
if (process.env.NODE_ENV !== 'production') {
  globalThis.__rateLimitMemory = memoryRateLimits;
}

export async function getRateLimitStatus(
  userId: string,
  action: string,
  limit: number,
  windowSeconds = 86400
) {
  if (limit >= 999) {
    return { allowed: true, remaining: 999, limit: 999, resetAt: 0 };
  }

  const key = CacheKey.rateLimit(userId, action);

  // 1. Try Redis
  try {
    const raw = await redis.get<number>(key);
    if (raw !== null && raw !== undefined) {
      const used = Number(raw);
      const ttl = await redis.ttl(key);
      const resetAt = Date.now() + (ttl > 0 ? ttl * 1000 : windowSeconds * 1000);
      return {
        allowed: used < limit,
        remaining: Math.max(0, limit - used),
        limit,
        resetAt,
      };
    }
  } catch {}

  // 2. Fallback to PostgreSQL DB
  try {
    const row = await db.marketData.findUnique({
      where: { type_code: { type: 'RATE_LIMIT', code: `${userId}:${action}` } },
    });
    if (row && row.data) {
      const parsed = JSON.parse(row.data) as RateLimitRecord;
      if (Date.now() <= parsed.resetAt) {
        return {
          allowed: parsed.count < limit,
          remaining: Math.max(0, limit - parsed.count),
          limit,
          resetAt: parsed.resetAt,
        };
      }
    }
  } catch {}

  // 3. Fallback to Memory
  const mem = memoryRateLimits.get(`${userId}:${action}`);
  if (mem && Date.now() <= mem.resetAt) {
    return {
      allowed: mem.count < limit,
      remaining: Math.max(0, limit - mem.count),
      limit,
      resetAt: mem.resetAt,
    };
  }

  return { allowed: limit > 0, remaining: limit, limit, resetAt: Date.now() + windowSeconds * 1000 };
}

export async function checkRateLimit(
  userId: string,
  action: string,
  limit: number,
  windowSeconds = 86400
) {
  const key = CacheKey.rateLimit(userId, action);
  const now = Date.now();

  // 1. Try Redis first
  try {
    const current = await redis.incr(key);
    if (current === 1) await redis.expire(key, windowSeconds);
    const ttl = await redis.ttl(key);
    const resetAt = now + (ttl > 0 ? ttl * 1000 : windowSeconds * 1000);
    // Asynchronously sync to DB for durability
    syncRateLimitToDb(userId, action, current, resetAt).catch(() => {});
    return { allowed: current <= limit, remaining: Math.max(0, limit - current), resetAt };
  } catch {}

  // 2. Fallback to PostgreSQL Database
  try {
    const code = `${userId}:${action}`;
    const row = await db.marketData.findUnique({
      where: { type_code: { type: 'RATE_LIMIT', code } },
    });

    let count = 1;
    let resetAt = now + windowSeconds * 1000;

    if (row && row.data) {
      const parsed = JSON.parse(row.data) as RateLimitRecord;
      if (now <= parsed.resetAt) {
        count = parsed.count + 1;
        resetAt = parsed.resetAt;
      }
    }

    const updatedRecord: RateLimitRecord = { count, resetAt };
    await db.marketData.upsert({
      where: { type_code: { type: 'RATE_LIMIT', code } },
      create: {
        type: 'RATE_LIMIT',
        code,
        name: `Rate Limit: ${action}`,
        data: JSON.stringify(updatedRecord),
      },
      update: {
        data: JSON.stringify(updatedRecord),
      },
    });

    memoryRateLimits.set(code, updatedRecord);
    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      resetAt,
    };
  } catch {}

  // 3. Fallback to Memory
  const memKey = `${userId}:${action}`;
  const mem = memoryRateLimits.get(memKey);
  let count = 1;
  let resetAt = now + windowSeconds * 1000;
  if (mem && now <= mem.resetAt) {
    count = mem.count + 1;
    resetAt = mem.resetAt;
  }
  const rec: RateLimitRecord = { count, resetAt };
  memoryRateLimits.set(memKey, rec);
  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    resetAt,
  };
}

async function syncRateLimitToDb(userId: string, action: string, count: number, resetAt: number) {
  try {
    const code = `${userId}:${action}`;
    const record: RateLimitRecord = { count, resetAt };
    memoryRateLimits.set(code, record);
    await db.marketData.upsert({
      where: { type_code: { type: 'RATE_LIMIT', code } },
      create: {
        type: 'RATE_LIMIT',
        code,
        name: `Rate Limit: ${action}`,
        data: JSON.stringify(record),
      },
      update: {
        data: JSON.stringify(record),
      },
    });
  } catch {}
}

const AI_LIMITS = { FREE: 5, PRO: 100, ELITE: 999999 } as const;
export async function checkAILimit(userId: string, plan: 'FREE' | 'PRO' | 'ELITE') {
  return checkRateLimit(userId, 'ai_call', AI_LIMITS[plan]);
}

export type LastMarketQuote = {
  symbol: string;
  price: number;
  prevClose: number;
  changePoints: number;
  changePct: number;
  high52?: number;
  low52?: number;
  timeMs: number;
  dateStr: string;
  isoDate: string;
};

declare global {
  var __lastMarketPricesMemory: Map<string, LastMarketQuote> | undefined;
}
export const lastMarketPricesMemory =
  globalThis.__lastMarketPricesMemory ?? new Map<string, LastMarketQuote>();
if (process.env.NODE_ENV !== 'production') {
  globalThis.__lastMarketPricesMemory = lastMarketPricesMemory;
}

/**
 * Saves the latest live price with timestamp and formatted date into Redis,
 * DB marketData table, and in-memory Map for resilient fallbacks.
 */
export async function saveLastMarketPrice(symbol: string, quote: LastMarketQuote): Promise<void> {
  // 1. Update in-memory storage immediately (0ms)
  lastMarketPricesMemory.set(symbol, quote);

  // 2. Persist to Redis asynchronously without blocking
  redis.set('market:last:' + symbol, JSON.stringify(quote)).catch(() => {});

  // 3. Persist to PostgreSQL DB marketData table for long-term survival
  db.marketData.upsert({
    where: { type_code: { type: 'LAST_PRICE', code: symbol } },
    create: {
      type: 'LAST_PRICE',
      code: symbol,
      name: `Last Price: ${symbol}`,
      data: JSON.stringify(quote),
    },
    update: {
      data: JSON.stringify(quote),
    },
  }).catch(() => {});
}

/**
 * Retrieves the last recorded price with date from Redis (or fallback to DB/Memory).
 */
export async function getLastMarketPrice(symbol: string): Promise<LastMarketQuote | null> {
  // 1. Check in-memory storage first (instantaneous, 0ms latency)
  if (lastMarketPricesMemory.has(symbol)) {
    return lastMarketPricesMemory.get(symbol)!;
  }

  // 2. Check Redis with a 1.5s timeout
  try {
    const redisPromise = redis.get<any>('market:last:' + symbol);
    const timeoutPromise = new Promise<null>((_, reject) =>
      setTimeout(() => reject(new Error('redis_timeout')), 1500)
    );
    const raw = await Promise.race([redisPromise, timeoutPromise]);
    if (raw) {
      const parsed: LastMarketQuote = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (parsed && typeof parsed.price === 'number') {
        lastMarketPricesMemory.set(symbol, parsed);
        return parsed;
      }
    }
  } catch {}

  // 3. Check DB marketData with a 1.5s timeout
  try {
    const dbPromise = db.marketData.findUnique({
      where: { type_code: { type: 'LAST_PRICE', code: symbol } },
    });
    const timeoutPromise = new Promise<null>((_, reject) =>
      setTimeout(() => reject(new Error('db_timeout')), 1500)
    );
    const row = await Promise.race([dbPromise, timeoutPromise]);
    if (row && (row as any).data) {
      const parsed = JSON.parse((row as any).data) as LastMarketQuote;
      if (parsed && typeof parsed.price === 'number') {
        lastMarketPricesMemory.set(symbol, parsed);
        return parsed;
      }
    }
  } catch {}

  return null;
}

/**
 * Synchronously get in-memory last price if available.
 */
export function getSyncLastMarketPrice(symbol: string): LastMarketQuote | null {
  return lastMarketPricesMemory.get(symbol) ?? null;
}


