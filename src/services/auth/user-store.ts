import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { Prisma } from "@prisma/client";
import { demoCredentials } from "@/config/auth";
import { prisma } from "@/lib/prisma";

/**
 * DB-backed user store. Optional demo credentials work only in development;
 * production authentication and registration fail closed when the DB is offline.
 */

export type UserRole = "CUSTOMER" | "ADMIN";

export type StoredUser = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  image?: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
};

/** A user object safe to send to the client (no password hash). */
export type SafeUser = Omit<StoredUser, "passwordHash">;

const memoryUsers = new Map<string, StoredUser>();

function hashPassword(password: string, salt = randomBytes(16).toString("hex")): string {
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function passwordMatches(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(key, "hex");
  return expected.length === derived.length && timingSafeEqual(expected, derived);
}

export function toSafeUser(user: StoredUser): SafeUser {
  const { passwordHash: _passwordHash, ...safe } = user;
  return safe;
}

function demoEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.ENABLE_LOCAL_DEMO === "true";
}

function seedBuiltinUsers() {
  if (!demoEnabled()) return;
  const demoEmail = demoCredentials.email.toLowerCase();
  if (!memoryUsers.has(demoEmail)) {
    memoryUsers.set(demoEmail, {
      id: randomUUID(),
      name: "Priya Sharma",
      email: demoCredentials.email,
      phone: "+91 98765 43210",
      passwordHash: hashPassword(demoCredentials.password),
      role: "CUSTOMER",
      createdAt: new Date().toISOString(),
    });
  }


}

export async function findUserByEmail(email: string): Promise<StoredUser | undefined> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return undefined;

  try {
    const row = await prisma.user.findUnique({
      where: { email: normalized },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        passwordHash: true,
        role: true,
        createdAt: true,
      },
    });
    if (row && row.passwordHash) {
      return {
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone ?? undefined,
        image: row.image ?? undefined,
        passwordHash: row.passwordHash,
        role: row.role === "ADMIN" ? "ADMIN" : "CUSTOMER",
        createdAt: row.createdAt.toISOString(),
      };
    }
  } catch (error) {
    if (!demoEnabled()) throw error;
  }

  if (!demoEnabled()) return undefined;
  seedBuiltinUsers();
  return memoryUsers.get(normalized);
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<SafeUser> {
  const key = input.email.trim().toLowerCase();
  const existing = await findUserByEmail(key);
  if (existing) throw new Error("user_exists");

  const passwordHash = hashPassword(input.password);
  const cleanName = input.name.trim();
  const cleanPhone = input.phone?.trim() || undefined;

  try {
    const created = await prisma.user.create({
      data: {
        name: cleanName,
        email: key,
        phone: cleanPhone ?? null,
        passwordHash,
        role: "CUSTOMER",
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        role: true,
        createdAt: true,
      },
    });
    return {
      id: created.id,
      name: created.name,
      email: created.email,
      phone: created.phone ?? undefined,
      image: created.image ?? undefined,
      role: created.role === "ADMIN" ? "ADMIN" : "CUSTOMER",
      createdAt: created.createdAt.toISOString(),
    };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new Error("user_exists");
    }
    if (!demoEnabled()) throw err;
    const user: StoredUser = {
      id: randomUUID(),
      name: cleanName,
      email: key,
      phone: cleanPhone,
      passwordHash,
      role: "CUSTOMER",
      createdAt: new Date().toISOString(),
    };
    memoryUsers.set(key, user);
    return toSafeUser(user);
  }
}

export async function verifyCredentials(email: string, password: string): Promise<SafeUser | null> {
  if (!password || password.length > 1024) return null;
  // A DB error must never grant access to a fallback account.
  const user = await findUserByEmail(email).catch(() => undefined);
  if (!user || !passwordMatches(password, user.passwordHash)) return null;
  return toSafeUser(user);
}
