import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { getSiteSettings } from "@/services/settings.service";

export const metadata: Metadata = { title: "Terms of Service" };
export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const settings = await getSiteSettings();
  return (
    <div className="w-full bg-surface py-14">
      <Container className="max-w-3xl">
        <div className="rounded-3xl border border-line bg-white p-8 shadow-card">
          <span className="inline-block rounded-full bg-section px-3.5 py-1 text-[12px] font-bold uppercase tracking-wider text-brand-dark">
            Policies
          </span>
          <h1 className="mt-3 font-display text-[36px] text-plum">Terms of Service</h1>
          <div className="mt-5 whitespace-pre-line font-body text-[15px] leading-relaxed text-plum-muted">
            {settings.policies.termsBody}
          </div>
        </div>
      </Container>
    </div>
  );
}
