import type { Metadata } from "next";
import Link from "next/link";
import { getSiteSettings } from "@/services/settings.service";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Breadcrumbs } from "@/components/layout/WhatsAppButton";
import { ShopHero } from "@/features/shop";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Our Story",
  description:
    "WrapUrs turns your photos, names and memories into handcrafted keepsakes. Learn how we craft each personalized gift with care.",
};

export default async function AboutPage() {
  const { aboutPage } = await getSiteSettings();

  return (
    <>
      <Container className="pt-6">
        <Breadcrumbs items={[{ label: "About" }]} />
      </Container>

      <ShopHero
        title={aboutPage.title}
        highlight={aboutPage.highlight}
        subtitle={aboutPage.subtitle}
        image={aboutPage.heroImage}
        imageBadge={aboutPage.imageBadge}
        stats={[{ icon: "volunteer_activism", label: aboutPage.eyebrow }]}
      >
        <Link
          href={aboutPage.ctaHref || "/shop"}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-mono text-[13px] font-semibold uppercase tracking-[0.12em] text-white shadow-soft transition-colors hover:bg-brand-dark"
        >
          <span>{aboutPage.ctaLabel || "Explore the Shop"}</span>
          <Icon name="arrow_forward" className="text-[18px]" />
        </Link>
      </ShopHero>

      <section className="py-12 sm:py-16">
        <Container>
          <div className="mx-auto max-w-3xl text-center">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-brand">
              {aboutPage.eyebrow}
            </p>
            <h2 className="mt-2 font-display text-[32px] leading-tight text-plum sm:text-[40px]">
              {aboutPage.storyHeading}
            </h2>
            <div className="mt-5 space-y-4 font-body text-[16px] leading-relaxed text-plum-muted">
              {aboutPage.storyParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </div>

          {aboutPage.pillars.length > 0 ? (
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {aboutPage.pillars.map((pillar, idx) => (
                <article
                  key={`${pillar.title}-${idx}`}
                  className="flex flex-col items-start gap-3 rounded-[22px] border border-line bg-white p-6 shadow-soft"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-section text-brand">
                    <Icon name={pillar.icon || "auto_awesome"} className="text-[24px]" />
                  </span>
                  <h3 className="font-display text-[22px] text-plum">{pillar.title}</h3>
                  <p className="font-body text-[14.5px] leading-relaxed text-plum-muted">
                    {pillar.description}
                  </p>
                </article>
              ))}
            </div>
          ) : null}
        </Container>
      </section>
    </>
  );
}
