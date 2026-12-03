"use client";

import Link from "next/link";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { StaggerGroup, StaggerItem } from "@/components/motion";
import { categories as defaultCategories, categoriesSection } from "@/config/content";

export type CategoryTile = { name: string; icon: string; href: string };

/**
 * CategoryGrid — Home "Shop by Category" tiles.
 *
 * The Home page (a server component) passes the database categories here;
 * when no prop is supplied it falls back to the built-in demo list, so the
 * component keeps working standalone.
 */
export function CategoryGrid({ categories = defaultCategories }: { categories?: CategoryTile[] }) {
  return (
    <section className="bg-section py-14">
      <Container>
        <SectionHeading title={categoriesSection.title} highlight={categoriesSection.highlight} />

        <StaggerGroup
          stagger={0.04}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6 lg:gap-5"
        >
          {categories.map((cat) => (
            <StaggerItem key={cat.name}>
              <Link
                href={cat.href}
                className="group flex h-full flex-col items-center rounded-[20px] border border-line bg-white p-3.5 text-center shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-cardHover sm:rounded-[24px] sm:p-5"
              >
                <div className="mb-2.5 flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-brand transition-all duration-300 group-hover:scale-110 group-hover:-rotate-3 group-hover:bg-brand group-hover:text-white sm:mb-3 sm:h-20 sm:w-20">
                  <Icon name={cat.icon} className="text-[28px] transition-transform duration-300 group-hover:scale-105 sm:text-[36px]" />
                </div>
                <h3 className="font-display text-[17px] leading-snug text-plum transition-colors group-hover:text-brand sm:text-[21px]">
                  {cat.name}
                </h3>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </Container>
    </section>
  );
}
