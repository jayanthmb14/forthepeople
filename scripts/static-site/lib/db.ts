/** Stands in for src/lib/db.ts on Cloudflare: one database client per request (see request-scope.ts). */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma";
import { scope } from "./request-scope";

function client(): PrismaClient {
  const current = scope.getStore();
  if (!current) throw new Error("database used outside a request");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  current.db ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 1 }) });
  return current.db as PrismaClient;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const db = client();
    const value = Reflect.get(db, prop, db);
    return typeof value === "function" ? value.bind(db) : value;
  },
});

export default prisma;
