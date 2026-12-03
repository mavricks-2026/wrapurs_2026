"use client";

import { motion } from "framer-motion";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { StaggerGroup, StaggerItem } from "@/components/motion";
import { animationConfig } from "@/config/motion";
import { howItWorks } from "@/config/content";

export function HowItWorks() {
  return (
    <section className="bg-section py-16">
      <Container>
        <SectionHeading title={howItWorks.title} highlight={howItWorks.highlight} />

        <div className="relative">
          {/* Desktop step connector draw line */}
          <motion.div
            aria-hidden
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: animationConfig.viewportOnce, amount: "some" }}
            transition={{ duration: 0.9, delay: 0.2, ease: animationConfig.ease.out }}
            className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-[52px] hidden h-0.5 origin-left bg-gradient-to-r from-brand/20 via-brand/50 to-brand/20 lg:block"
          />

          <StaggerGroup className="relative grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {howItWorks.steps.map((step) => (
              <StaggerItem key={step.step}>
                <div className="group flex h-full flex-col items-center rounded-[24px] border border-line bg-white p-6 text-center shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-cardHover">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-soft transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                    <Icon name={step.icon} className="text-[28px]" />
                  </div>
                  <div className="mb-1 font-display text-[17px] text-brand">{step.step}</div>
                  <h3 className="mb-2 font-display text-[22px] text-plum">{step.title}</h3>
                  <p className="font-body text-[14px] leading-relaxed text-plum-muted">
                    {step.description}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </Container>
    </section>
  );
}
