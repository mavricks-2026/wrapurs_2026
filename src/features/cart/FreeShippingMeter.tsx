"use client";

import { motion } from "framer-motion";
import { cartContent } from "@/config/cart";
import { Icon } from "@/components/ui/Icon";
import { formatPrice } from "@/lib/utils";
import { animationConfig } from "@/config/motion";

/**
 * FreeShippingMeter — animated progress bar toward the free delivery threshold
 * (`cartContent.freeDeliveryThreshold`). Used inside CartDrawer and CartSummary.
 */
export function FreeShippingMeter({ subtotal }: { subtotal: number }) {
  const threshold = cartContent.freeDeliveryThreshold;
  const remaining = Math.max(0, threshold - subtotal);
  const pct = Math.min(100, Math.max(4, Math.round((subtotal / threshold) * 100)));
  const unlocked = remaining === 0;

  return (
    <div className="rounded-[14px] border border-line bg-section/70 px-3.5 py-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2 font-body text-[12px]">
        <span className="flex items-center gap-1.5 font-semibold text-plum">
          <Icon
            name={unlocked ? "celebration" : "local_shipping"}
            className="text-[16px] text-brand"
          />
          {unlocked ? (
            <span className="text-brand-dark">You&apos;ve unlocked FREE Express Delivery!</span>
          ) : (
            <span>
              Add <strong className="text-brand-dark">{formatPrice(remaining)}</strong> more for{" "}
              <strong className="text-brand-dark">FREE delivery</strong>
            </span>
          )}
        </span>
        <span className="font-mono text-[11px] font-bold text-brand-dark">{pct}%</span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-white/90 ring-1 ring-line/60">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: animationConfig.duration.base, ease: animationConfig.ease.out }}
          className="h-full rounded-full bg-gradient-to-r from-brand to-brand-dark"
        />
      </div>
    </div>
  );
}
