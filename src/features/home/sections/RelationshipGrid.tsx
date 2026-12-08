"use client";

import Link from "next/link";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { StaggerGroup, StaggerItem } from "@/components/motion";
import type { SiteSettings } from "@/services/settings.service";

/**
 * RelationshipGrid — Home "For Relationship" 5-column photo grid shown directly
 * below "Shop by Category".
 */
export function RelationshipGrid({
  settings,
}: {
  settings: SiteSettings["relationshipSection"];
}) {
  if (!settings.enabled || settings.items.length === 0) return null;

  return (
    <section className="bg-surface py-14">
      <Container>
        <SectionHeading
          title={settings.title || "For Relationship"}
          highlight={settings.highlight || "Relationship"}
        />

        <StaggerGroup
          stagger={0.04}
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5"
        >
          {settings.items.map((item) => (
            <StaggerItem key={item.id}>
              <Link
                href={item.href || "/shop"}
                className="group flex h-full flex-col items-center text-center"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-[20px] border border-line bg-white shadow-soft transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-cardHover">
                  {item.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.imageUrl}
                      alt={item.label}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-section text-brand transition-colors duration-300 group-hover:bg-brand group-hover:text-white">
                      <Icon
                        name="favorite"
                        className="text-[40px] transition-transform duration-300 group-hover:scale-110 sm:text-[48px]"
                      />
                    </div>
                  )}
                </div>
                <h3 className="mt-2.5 font-display text-[17px] leading-snug text-plum transition-colors group-hover:text-brand sm:text-[19px]">
                  {item.label}
                </h3>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </Container>
    </section>
  );
}
