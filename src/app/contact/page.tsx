import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { getSiteSettings } from "@/services/settings.service";

export const metadata: Metadata = { title: "Contact Us" };
export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const { contact, footer } = settings;

  return (
    <div className="w-full bg-surface py-14">
      <Container className="max-w-3xl">
        <div className="rounded-3xl border border-line bg-white p-8 shadow-card">
          <span className="inline-block rounded-full bg-section px-3.5 py-1 text-[12px] font-bold uppercase tracking-wider text-brand-dark">
            Get in Touch
          </span>
          <h1 className="mt-3 font-display text-[36px] text-plum">Contact Us</h1>
          <p className="mt-2 font-body text-[15px] text-plum-muted">
            Have a custom request, bulk gifting inquiry, or question about your keepsake order? We&apos;d
            love to help.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">Email</p>
              <a
                href={`mailto:${contact.email}`}
                className="mt-1 block font-body text-[15px] font-semibold text-brand-dark hover:underline"
              >
                {contact.email}
              </a>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">
                WhatsApp Support
              </p>
              <a
                href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 block font-body text-[15px] font-semibold text-brand-dark hover:underline"
              >
                {contact.whatsapp}
              </a>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">
                Support Hours
              </p>
              <p className="mt-1 font-body text-[14px] text-plum">{contact.hours}</p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-[12px] font-bold uppercase tracking-wide text-plum-muted">
                Studio Address
              </p>
              <p className="mt-1 font-body text-[14px] text-plum">{footer.address}</p>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
