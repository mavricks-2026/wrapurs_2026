import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/**
 * Shared server-side ADMIN check for admin API route handlers.
 * Middleware and the admin layout already gate pages; every mutating API
 * route must call this too — the UI is never trusted for security.
 */
export async function requireAdmin(): Promise<boolean> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN" || !session.user.id) return false;
  // Re-check persisted role so removing an administrator revokes existing sessions.
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  }).catch(() => null);
  return user?.role === "ADMIN";
}
