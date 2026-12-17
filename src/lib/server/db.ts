import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/*
 * The CMS database (PostgreSQL through Prisma). The connection string comes only from the DATABASE_URL environment
 * variable (.env.local in development, the host's environment settings in production) and never reaches the browser.
 */

const globalForPrisma = globalThis as unknown as { __sabariPrisma?: PrismaClient };

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function db(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set: the CMS database is not configured.");
  if (!globalForPrisma.__sabariPrisma) {
    const adapter = new PrismaPg({
      connectionString: url,
      max: Number(process.env.DATABASE_POOL_MAX ?? 5),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    globalForPrisma.__sabariPrisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.__sabariPrisma;
}
