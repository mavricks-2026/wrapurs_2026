import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export type ActivityEntryInput = {
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
  actorId?: string | null;
  actorEmail?: string | null;
};

/**
 * Record an admin/system activity event. Fails softly so audit logging never
 * interrupts a primary business transaction.
 */
export async function logActivity(input: ActivityEntryInput): Promise<void> {
  try {
    let actorId = input.actorId ?? null;
    let actorEmail = input.actorEmail ?? null;
    if (!actorId && !actorEmail) {
      const session = await auth();
      actorId = session?.user?.id ?? null;
      actorEmail = session?.user?.email ?? null;
    }
    await prisma.activityLog.create({
      data: {
        actorId,
        actorEmail,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        summary: input.summary,
        metadata: (input.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  } catch (err) {
    console.warn("Activity log write failed:", err);
  }
}

export async function listActivityLogs(options?: { entityType?: string; limit?: number }) {
  const limit = Math.min(Math.max(options?.limit ?? 100, 1), 300);
  return prisma.activityLog.findMany({
    where: options?.entityType && options.entityType !== "ALL"
      ? { entityType: options.entityType }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
