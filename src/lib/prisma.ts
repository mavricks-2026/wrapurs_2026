import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * prisma.ts — a single, shared Prisma Client for the whole app.
 *
 * Reusing one client across hot reloads in development prevents Next.js from
 * opening a new database connection pool on every file change (which can
 * exhaust Neon's connection limit).
 */

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new Error("DATABASE_URL must be configured.");
  const adapter = new PrismaPg({ connectionString, connectionTimeoutMillis: 5000, max: 10 });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
