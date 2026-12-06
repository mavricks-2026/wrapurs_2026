import type { Metadata } from "next";
import Link from "next/link";
import { listActivityLogs } from "@/services/activity.service";

export const metadata: Metadata = { title: "Admin · Activity Logs" };
export const dynamic = "force-dynamic";

export default async function AdminActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type = "ALL" } = await searchParams;
  const logs = await listActivityLogs({ entityType: type, limit: 150 });

  const types = ["ALL", "PRODUCT", "ORDER", "COUPON", "TEMPLATE", "SETTINGS"];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[28px] font-semibold text-plum">
            Activity &amp; Audit Logs
          </h1>
          <p className="mt-1 text-[14px] text-plum-muted">
            Chronological record of admin updates across products, orders, coupons, and settings.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {types.map((t) => (
            <Link
              key={t}
              href={`/admin/activity?type=${t}`}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                type === t
                  ? "bg-brand text-white"
                  : "border border-line bg-white text-plum-muted hover:border-brand hover:text-brand"
              }`}
            >
              {t}
            </Link>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-line bg-section text-[11.5px] font-semibold uppercase tracking-wider text-plum-muted">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-plum-muted">
                    No activity recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-section/40">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11.5px] text-plum-muted">
                      {log.createdAt.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3 text-plum-muted">{log.actorEmail ?? "System"}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-section px-2.5 py-0.5 text-[11px] font-semibold text-brand-dark">
                        {log.entityType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11.5px] font-semibold text-plum">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-plum">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
