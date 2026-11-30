import "server-only";
import { Redis } from "@upstash/redis";

/**
 * Tiny storage surface. Upstash Redis in production; an in-memory map for
 * local development when no Redis credentials are configured.
 */
export interface Store {
  getJSON<T>(key: string): Promise<T | null>;
  setJSON(key: string, value: unknown, ttlSeconds?: number): Promise<void>;
  /** Set only if absent. Returns true when this call set it. */
  setNX(key: string, value: string, ttlSeconds: number): Promise<boolean>;
  del(key: string): Promise<void>;
  incr(key: string, ttlSeconds: number): Promise<number>;
  zadd(key: string, score: number, member: string): Promise<void>;
  /** Highest scores first. */
  ztop(key: string, count: number): Promise<string[]>;
  hincr(key: string, field: string, by?: number): Promise<void>;
  hgetall(key: string): Promise<Record<string, number>>;
  lpushCapped(key: string, value: string, max: number): Promise<void>;
  lrange(key: string, count: number): Promise<string[]>;
}

function redisStore(redis: Redis): Store {
  return {
    async getJSON<T>(key: string) {
      return (await redis.get<T>(key)) ?? null;
    },
    async setJSON(key, value, ttlSeconds) {
      if (ttlSeconds) await redis.set(key, value, { ex: ttlSeconds });
      else await redis.set(key, value);
    },
    async setNX(key, value, ttlSeconds) {
      return (await redis.set(key, value, { nx: true, ex: ttlSeconds })) === "OK";
    },
    async del(key) {
      await redis.del(key);
    },
    async incr(key, ttlSeconds) {
      const n = await redis.incr(key);
      if (n === 1) await redis.expire(key, ttlSeconds);
      return n;
    },
    async zadd(key, score, member) {
      await redis.zadd(key, { score, member });
    },
    async ztop(key, count) {
      return (await redis.zrange<string[]>(key, 0, count - 1, { rev: true })) ?? [];
    },
    async hincr(key, field, by = 1) {
      await redis.hincrby(key, field, by);
    },
    async hgetall(key) {
      const raw = (await redis.hgetall<Record<string, string | number>>(key)) ?? {};
      return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Number(v)]));
    },
    async lpushCapped(key, value, max) {
      await redis.lpush(key, value);
      await redis.ltrim(key, 0, max - 1);
    },
    async lrange(key, count) {
      return (await redis.lrange<string>(key, 0, count - 1)) ?? [];
    },
  };
}

function memoryStore(): Store {
  const kv = new Map<string, { v: unknown; exp?: number }>();
  const live = (key: string) => {
    const e = kv.get(key);
    if (e?.exp && e.exp < Date.now()) {
      kv.delete(key);
      return undefined;
    }
    return e;
  };
  const put = (key: string, v: unknown, ttl?: number) =>
    kv.set(key, { v, exp: ttl ? Date.now() + ttl * 1000 : undefined });

  return {
    async getJSON<T>(key: string) {
      return (live(key)?.v as T) ?? null;
    },
    async setJSON(key, value, ttl) {
      put(key, structuredClone(value), ttl);
    },
    async setNX(key, value, ttl) {
      if (live(key)) return false;
      put(key, value, ttl);
      return true;
    },
    async del(key) {
      kv.delete(key);
    },
    async incr(key, ttl) {
      const e = live(key);
      const n = Number(e?.v ?? 0) + 1;
      kv.set(key, { v: n, exp: e?.exp ?? Date.now() + ttl * 1000 });
      return n;
    },
    async zadd(key, score, member) {
      const z = (live(key)?.v as Map<string, number>) ?? new Map<string, number>();
      z.set(member, score);
      put(key, z);
    },
    async ztop(key, count) {
      const z = (live(key)?.v as Map<string, number>) ?? new Map();
      return [...z.entries()].sort((a, b) => b[1] - a[1]).slice(0, count).map(([m]) => m);
    },
    async hincr(key, field, by = 1) {
      const h = (live(key)?.v as Record<string, number>) ?? {};
      h[field] = (h[field] ?? 0) + by;
      put(key, h);
    },
    async hgetall(key) {
      return { ...((live(key)?.v as Record<string, number>) ?? {}) };
    },
    async lpushCapped(key, value, max) {
      const l = (live(key)?.v as string[]) ?? [];
      l.unshift(value);
      put(key, l.slice(0, max));
    },
    async lrange(key, count) {
      return ((live(key)?.v as string[]) ?? []).slice(0, count);
    },
  };
}

const g = globalThis as unknown as { __store?: Store };

export function store(): Store {
  if (g.__store) return g.__store;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) {
    g.__store = redisStore(new Redis({ url, token }));
  } else {
    if (process.env.VERCEL_ENV === "production") {
      console.warn("No Redis configured: using in-memory store, data will not persist.");
    }
    g.__store = memoryStore();
  }
  return g.__store;
}

export const keys = {
  session: (sessionId: string) => `sts:session:${sessionId}`,
  sessionCard: (sessionId: string) => `sts:session-card:${sessionId}`,
  scoringLock: (sessionId: string) => `sts:scoring:${sessionId}`,
  card: (id: string) => `sts:card:${id}`,
  leaderboard: (scenario: string) => `sts:lb:${scenario}`,
  reactions: (sessionId: string) => `sts:react:${sessionId}`,
  recent: "sts:recent",
  stats: "sts:stats",
  ipDaily: (ip: string, day: string) => `sts:rl:${ip}:${day}`,
  globalDaily: (day: string) => `sts:budget:${day}`,
};
