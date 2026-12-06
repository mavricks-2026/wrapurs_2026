import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { getSiteSettings } from "@/services/settings.service";

export const metadata: Metadata = { title: "FAQ" };
export const dynamic = "force-dynamic";

export default async function FaqPage() {
  const settings = await getSiteSettings();
  const { faq } = settings;

  return (
    <div className="w-full bg-surface py-14">
      <Container className="max-w-3xl">
        <div className="rounded-3xl border border-line bg-white p-8 shadow-card">
          <span className="inline-block rounded-full bg-section px-3.5 py-1 text-[12px] font-bold uppercase tracking-wider text-brand-dark">
            Help Center
          </span>
          <h1 className="mt-3 font-display text-[36px] text-plum">{faq.title}</h1>
          <div className="mt-6 divide-y divide-line">
            {faq.items.map((item, idx) => (
              <div key={idx} className="py-4">
                <h2 className="font-display text-[20px] font-semibold text-plum">
                  {item.question}
                </h2>
                <p className="mt-1.5 font-body text-[14.5px] leading-relaxed text-plum-muted">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-6 rounded-2xl bg-section p-4 text-center text-[13.5px] text-plum">
            Still have questions?{" "}
            <Link href="/contact" className="font-semibold text-brand-dark underline">
              Contact our team →
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
