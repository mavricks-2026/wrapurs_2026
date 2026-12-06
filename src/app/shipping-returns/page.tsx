import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { getSiteSettings } from "@/services/settings.service";

export const metadata: Metadata = { title: "Shipping, Returns & Refunds" };
export const dynamic = "force-dynamic";

export default async function ShippingReturnsPage() {
  const settings = await getSiteSettings();
  return (
    <div className="w-full bg-surface py-14">
      <Container className="max-w-3xl">
        <div className="flex flex-col gap-6 rounded-3xl border border-line bg-white p-8 shadow-card">
          <div>
            <span className="inline-block rounded-full bg-section px-3.5 py-1 text-[12px] font-bold uppercase tracking-wider text-brand-dark">
              Policies
            </span>
            <h1 className="mt-3 font-display text-[36px] text-plum">
              Shipping, Returns &amp; Refunds
            </h1>
          </div>
          <div>
            <h2 className="font-display text-[22px] text-plum">Shipping &amp; Delivery</h2>
            <p className="mt-2 whitespace-pre-line font-body text-[15px] leading-relaxed text-plum-muted">
              {settings.policies.shippingBody}
            </p>
          </div>
          <div className="border-t border-line pt-5">
            <h2 className="font-display text-[22px] text-plum">Cancellation &amp; Refund Policy</h2>
            <p className="mt-2 whitespace-pre-line font-body text-[15px] leading-relaxed text-plum-muted">
              {settings.policies.refundBody}
            </p>
          </div>
        </div>
      </Container>
    </div>
  );
}
