"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { CustomizationField } from "@/config/personalization";
import { animationConfig } from "@/config/motion";

export function FieldLabelRow({
  field,
  htmlFor,
}: {
  field: CustomizationField;
  htmlFor?: string;
}) {
  const [tipOpen, setTipOpen] = useState(false);
  const [refOpen, setRefOpen] = useState(false);
  const tipText = field.helpText || field.info;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={htmlFor}
          className="flex flex-wrap items-center gap-1.5 font-body text-[13.5px] font-bold uppercase tracking-[0.04em] text-plum"
        >
          <span>{field.label}</span>
          {field.required ? <span className="text-red-500">*</span> : null}
          {field.additionalPriceInr && field.additionalPriceInr > 0 ? (
            <span className="rounded-full bg-section px-2 py-0.5 text-[11px] font-bold normal-case tracking-normal text-brand-dark">
              + ₹{field.additionalPriceInr}
            </span>
          ) : null}
          {tipText ? (
            <span
              className="relative inline-flex items-center"
              onMouseEnter={() => setTipOpen(true)}
              onMouseLeave={() => setTipOpen(false)}
            >
              <button
                type="button"
                aria-label={tipText}
                onClick={() => setTipOpen((v) => !v)}
                onBlur={() => setTipOpen(false)}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-plum-muted/80 text-[11px] font-bold text-white transition-colors hover:bg-brand"
              >
                i
              </button>
              <AnimatePresence>
                {tipOpen ? (
                  <motion.span
                    role="tooltip"
                    initial={{ opacity: 0, y: 4, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.95 }}
                    transition={{ duration: 0.16, ease: animationConfig.ease.out }}
                    className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-56 -translate-x-1/2 rounded-[10px] bg-plum px-3 py-2 text-center font-body text-[11.5px] font-medium normal-case leading-snug tracking-normal text-white shadow-card"
                  >
                    {tipText}
                    <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-plum" />
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </span>
          ) : null}
        </label>

        {field.referenceImageUrl ? (
          <button
            type="button"
            onClick={() => setRefOpen((v) => !v)}
            className="text-[11.5px] font-bold text-brand underline hover:text-brand-dark"
          >
            {refOpen ? "Hide Reference" : "View Example"}
          </button>
        ) : null}
      </div>

      {refOpen && field.referenceImageUrl ? (
        <div className="overflow-hidden rounded-[12px] border border-brand/25 bg-surface/60 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={field.referenceImageUrl}
            alt={`${field.label} reference`}
            className="max-h-40 w-auto rounded-[8px] object-contain"
          />
        </div>
      ) : null}
    </div>
  );
}
