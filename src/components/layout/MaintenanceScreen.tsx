import Link from "next/link";
import type { SiteSettings } from "@/services/settings.service";

export function MaintenanceScreen({
  maintenance,
  storeName,
}: {
  maintenance: SiteSettings["maintenance"];
  storeName: string;
}) {
  return (
    <div className="flex min-h-[75vh] items-center justify-center bg-surface px-4 py-16">
      <div className="max-w-lg rounded-3xl border border-line bg-white p-8 text-center shadow-card">
        <span className="inline-block rounded-full bg-section px-3.5 py-1 text-[12px] font-bold uppercase tracking-wider text-brand-dark">
          {storeName}
        </span>
        <h1 className="mt-4 font-display text-[32px] leading-tight text-plum">
          {maintenance.headline}
        </h1>
        <p className="mt-3 font-body text-[15px] leading-relaxed text-plum-muted">
          {maintenance.message}
        </p>
        {maintenance.returnNote ? (
          <p className="mt-4 rounded-2xl bg-section px-4 py-2.5 font-body text-[13px] font-semibold text-brand-dark">
            {maintenance.returnNote}
          </p>
        ) : null}
        <div className="mt-6">
          <Link
            href="/login?callbackUrl=/admin"
            className="text-[12px] font-semibold text-plum-muted underline hover:text-brand"
          >
            Store Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
}
