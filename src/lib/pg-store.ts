/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The Redis commands this project uses, kept in Postgres (one AdminSetting row
 * per key, "kv:<key>"), so nothing depends on a second paid service. It is for
 * things that must be remembered between runs: collected snapshots, locks,
 * sessions, job state. Short-lived answer caches do not belong here; see
 * src/lib/cache.ts.
 *
 * Used when STATE_STORE=postgres (src/lib/redis.ts).
 */
import { prisma } from "@/lib/db";

const PREFIX = "kv:";
type Fields = Record<string, unknown>;
/** v = value, e = expiry in ms (absent: kept for good). */
type Stored = { v: unknown; e?: number };

/** Upstash hands back parsed JSON, so "5" is read as 5 and '{"a":1}' as an object. */
function parsed(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

/** Redis glob → SQL LIKE. Only * is used in this project. */
const likePattern = (glob: string) => (PREFIX + glob).replace(/[\\%_]/g, "\\$&").replace(/\*/g, "%");

export class PgStore {
  private async read(key: string): Promise<Stored | null> {
    const row = await prisma.adminSetting.findUnique({ where: { key: PREFIX + key }, select: { value: true } });
    if (!row) return null;
    const stored = JSON.parse(row.value) as Stored;
    return stored.e !== undefined && stored.e <= Date.now() ? null : stored;
  }

  private async write(key: string, stored: Stored): Promise<void> {
    const value = JSON.stringify(stored);
    await prisma.adminSetting.upsert({ where: { key: PREFIX + key }, update: { value }, create: { key: PREFIX + key, value } });
  }

  /** Read, change and write one key without another run getting in between. */
  private async change<T>(key: string, edit: (stored: Stored | null) => { next?: Stored; result: T }): Promise<T> {
    return prisma.$transaction(async (tx) => {
      // Held until the transaction ends; also covers a key that has no row yet.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${PREFIX + key}))`;
      const row = await tx.adminSetting.findUnique({ where: { key: PREFIX + key }, select: { value: true } });
      const stored = row ? (JSON.parse(row.value) as Stored) : null;
      const { next, result } = edit(stored && stored.e !== undefined && stored.e <= Date.now() ? null : stored);
      if (next) {
        const value = JSON.stringify(next);
        await tx.adminSetting.upsert({ where: { key: PREFIX + key }, update: { value }, create: { key: PREFIX + key, value } });
      }
      return result;
    });
  }

  async ping(): Promise<string> {
    await prisma.$queryRaw`SELECT 1`;
    return "PONG";
  }

  async get<T>(key: string): Promise<T | null> {
    return (parsed((await this.read(key))?.v ?? null) as T) ?? null;
  }

  async mget<T extends unknown[]>(...keys: string[]): Promise<T> {
    const rows = await prisma.adminSetting.findMany({ where: { key: { in: keys.map((k) => PREFIX + k) } }, select: { key: true, value: true } });
    const byKey = new Map(rows.map((r) => [r.key, JSON.parse(r.value) as Stored]));
    return keys.map((k) => {
      const stored = byKey.get(PREFIX + k);
      return !stored || (stored.e !== undefined && stored.e <= Date.now()) ? null : (parsed(stored.v) ?? null);
    }) as T;
  }

  async set(key: string, value: unknown, options: { ex?: number; nx?: boolean } = {}): Promise<"OK" | null> {
    const next: Stored = { v: value, ...(options.ex ? { e: Date.now() + options.ex * 1000 } : {}) };
    if (options.nx) return this.change(key, (stored) => (stored ? { result: null } : { next, result: "OK" as const }));
    await this.write(key, next);
    return "OK";
  }

  async del(...keys: string[]): Promise<number> {
    if (!keys.length) return 0;
    return (await prisma.adminSetting.deleteMany({ where: { key: { in: keys.map((k) => PREFIX + k) } } })).count;
  }

  async exists(...keys: string[]): Promise<number> {
    return (await this.mget<unknown[]>(...keys)).filter((v) => v !== null).length;
  }

  async expire(key: string, seconds: number): Promise<number> {
    return this.change(key, (stored) => (stored ? { next: { ...stored, e: Date.now() + seconds * 1000 }, result: 1 } : { result: 0 }));
  }

  async incr(key: string): Promise<number> {
    return this.incrby(key, 1);
  }

  async incrby(key: string, by: number): Promise<number> {
    return this.change(key, (stored) => {
      const value = Number(stored?.v ?? 0) + by;
      return { next: { ...stored, v: value }, result: value };
    });
  }

  /** Everything in one go: the project has hundreds of keys, not millions. */
  async scan(_cursor: string | number, options: { match?: string; count?: number } = {}): Promise<[string, string[]]> {
    const rows = await prisma.$queryRaw<{ key: string }[]>`SELECT key FROM "AdminSetting" WHERE key LIKE ${likePattern(options.match ?? "*")}`;
    return ["0", rows.map((r) => r.key.slice(PREFIX.length))];
  }

  async hset(key: string, fields: Fields): Promise<number> {
    return this.change(key, (stored) => {
      const before = (stored?.v ?? {}) as Fields;
      return { next: { ...stored, v: { ...before, ...fields } }, result: Object.keys(fields).filter((f) => !(f in before)).length };
    });
  }

  async hgetall<T>(key: string): Promise<T | null> {
    const all = (await this.read(key))?.v as Fields | undefined;
    return all ? (Object.fromEntries(Object.entries(all).map(([f, v]) => [f, parsed(v)])) as T) : null;
  }

  async hmget<T>(key: string, ...fields: string[]): Promise<T | null> {
    const all = await this.hgetall<Fields>(key);
    return all ? (Object.fromEntries(fields.map((f) => [f, all[f] ?? null])) as T) : null;
  }

  async hdel(key: string, ...fields: string[]): Promise<number> {
    return this.change(key, (stored) => {
      if (!stored) return { result: 0 };
      const left = { ...(stored.v as Fields) };
      const gone = fields.filter((f) => f in left);
      gone.forEach((f) => delete left[f]);
      return { next: { ...stored, v: left }, result: gone.length };
    });
  }

  // Sorted sets are kept as { member: score }.
  async zadd(key: string, item: { score: number; member: string }): Promise<number> {
    return this.hset(key, { [item.member]: item.score });
  }

  async zrange<T extends unknown[]>(key: string, start: number, stop: number): Promise<T> {
    const all = Object.entries(((await this.read(key))?.v ?? {}) as Record<string, number>).sort((a, b) => a[1] - b[1]);
    return all.slice(start, stop === -1 ? undefined : stop + 1).map(([member]) => parsed(member)) as T;
  }

  async zremrangebyscore(key: string, min: number, max: number): Promise<number> {
    return this.change(key, (stored) => {
      if (!stored) return { result: 0 };
      const all = Object.entries(stored.v as Record<string, number>);
      const left = all.filter(([, score]) => score < min || score > max);
      return { next: { ...stored, v: Object.fromEntries(left) }, result: all.length - left.length };
    });
  }

  /** Removes rows past their expiry. The job runner calls it once per batch. */
  async purgeExpired(): Promise<number> {
    return prisma.$executeRaw`
      DELETE FROM "AdminSetting"
      WHERE key LIKE 'kv:%' AND (value::jsonb ->> 'e') IS NOT NULL AND (value::jsonb ->> 'e')::numeric < ${Date.now()}`;
  }
}
