"use client";

import Link from "next/link";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { StaggerGroup, StaggerItem } from "@/components/motion";
import { categories as defaultCategories, categoriesSection } from "@/config/content";

export type CategoryTile = {
  name: string;
  icon: string;
  imageUrl?: string | null;
  href: string;
};

/**
 * CategoryGrid — Home "Shop by Category" photo tiles.
 * Renders square rounded-corner product photos with the category name centered
 * below (falling back to the Material icon when no photo is uploaded yet).
 */
export function CategoryGrid({ categories = defaultCategories }: { categories?: CategoryTile[] }) {
  return (
    <section className="bg-section py-14">
      <Container>
        <SectionHeading title={categoriesSection.title} highlight={categoriesSection.highlight} />

        <StaggerGroup
          stagger={0.04}
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5"
        >
          {categories.map((cat) => (
            <StaggerItem key={cat.name}>
              <Link
                href={cat.href}
                className="group flex h-full flex-col items-center text-center"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-[20px] border border-line bg-white shadow-soft transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-cardHover">
                  {cat.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-surface text-brand transition-colors duration-300 group-hover:bg-brand group-hover:text-white">
                      <Icon
                        name={cat.icon}
                        className="text-[42px] transition-transform duration-300 group-hover:scale-110 sm:text-[52px]"
                      />
                    </div>
                  )}
                </div>
                <h3 className="mt-2.5 font-display text-[17px] leading-snug text-plum transition-colors group-hover:text-brand sm:text-[19px]">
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
