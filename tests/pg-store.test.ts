// The Redis commands kept in Postgres (src/lib/pg-store.ts), against an
// in-memory AdminSetting table. Locks between two runs need a real database;
// here the point is values, expiry and key matching.
import { beforeEach, describe, expect, it, vi } from "vitest";

const rows = new Map<string, string>();
const adminSetting = {
  findUnique: async ({ where }: { where: { key: string } }) => (rows.has(where.key) ? { value: rows.get(where.key)! } : null),
  findMany: async ({ where }: { where: { key: { in: string[] } } }) =>
    where.key.in.filter((key) => rows.has(key)).map((key) => ({ key, value: rows.get(key)! })),
  upsert: async ({ where, create }: { where: { key: string }; create: { value: string } }) => void rows.set(where.key, create.value),
  deleteMany: async ({ where }: { where: { key: { in: string[] } } }) => ({ count: where.key.in.filter((key) => rows.delete(key)).length }),
};
const db = {
  adminSetting,
  $executeRaw: async () => 1,
  $transaction: async (work: (tx: unknown) => unknown) => work(db),
};
vi.doMock("@/lib/db", () => ({ prisma: db }));

const { PgStore } = await import("@/lib/pg-store");

const store = new PgStore();

beforeEach(() => {
  rows.clear();
  vi.useRealTimers();
});

describe("PgStore", () => {
  it("hands values back the way Upstash does: JSON text comes back parsed", async () => {
    await store.set("a", { x: 1 });
    await store.set("b", "5");
    await store.set("c", "plain text");
    expect(await store.mget("a", "b", "c", "none")).toEqual([{ x: 1 }, 5, "plain text", null]);
  });

  it("keeps its rows apart from the admin's own settings", async () => {
    await store.set("a", 1);
    expect([...rows.keys()]).toEqual(["kv:a"]);
  });

  it("gives a lock to one run, and again once it has expired", async () => {
    vi.useFakeTimers();
    expect(await store.set("lock", 1, { nx: true, ex: 60 })).toBe("OK");
    expect(await store.set("lock", 1, { nx: true, ex: 60 })).toBeNull();
    vi.advanceTimersByTime(61_000);
    expect(await store.exists("lock")).toBe(0);
    expect(await store.set("lock", 1, { nx: true, ex: 60 })).toBe("OK");
  });

  it("counts, and starts from zero after the window ends", async () => {
    vi.useFakeTimers();
    expect(await store.incr("n")).toBe(1);
    await store.expire("n", 60);
    expect(await store.incr("n")).toBe(2);
    vi.advanceTimersByTime(61_000);
    expect(await store.incr("n")).toBe(1);
  });

  it("deletes and says how many", async () => {
    await store.set("a", 1);
    expect(await store.del("a", "none")).toBe(1);
    expect(await store.get("a")).toBeNull();
  });
});
