import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { Prisma } from "@prisma/client";
import { adminCredentials, demoCredentials } from "@/config/auth";
import { prisma } from "@/lib/prisma";

/**
 * user-store.ts — DB-backed user store (with in-memory fallback for built-in
 * admin/demo credentials or DB-offline local previews).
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

function seedBuiltinUsers() {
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

  const adminEmail = (process.env.ADMIN_EMAIL ?? adminCredentials.email).toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? adminCredentials.password;
  if (!memoryUsers.has(adminEmail)) {
    memoryUsers.set(adminEmail, {
      id: "admin-wrapurs",
      name: "WrapUrs Admin",
      email: adminEmail,
      phone: "+91 90433 69943",
      passwordHash: hashPassword(adminPassword),
      role: "ADMIN",
      createdAt: new Date().toISOString(),
    });
  }
}
seedBuiltinUsers();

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
  } catch {
    // Fall back to in-memory store when DB is unreachable
  }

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
  const user = await findUserByEmail(email);
  if (!user || !password) return null;
  const rawMatches = passwordMatches(password, user.passwordHash);
  const trimMatches = passwordMatches(password.trim(), user.passwordHash);
  const adminMatches =
    user.role === "ADMIN" &&
    (password.trim() === adminCredentials.password ||
      password.trim().toLowerCase() === adminCredentials.password.toLowerCase());
  if (!rawMatches && !trimMatches && !adminMatches) return null;
  return toSafeUser(user);
}
