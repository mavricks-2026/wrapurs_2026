"use client";

import { createContext, useContext } from "react";
import {
  DEFAULT_DELIVERY_SETTINGS,
  normalizeDeliverySettings,
  type DeliverySettings,
} from "@/lib/delivery";
import {
  DEFAULT_GIFT_WRAP_SETTINGS,
  normalizeGiftWrapSettings,
  type GiftWrapSettings,
} from "@/lib/gift-wrap";

const DeliverySettingsContext = createContext<DeliverySettings>(DEFAULT_DELIVERY_SETTINGS);
const GiftWrapSettingsContext = createContext<GiftWrapSettings>(DEFAULT_GIFT_WRAP_SETTINGS);

export function DeliverySettingsProvider({
  delivery,
  giftWrap,
  children,
}: {
  delivery?: Partial<DeliverySettings> | null;
  giftWrap?: Partial<GiftWrapSettings> | null;
  children: React.ReactNode;
}) {
  const deliveryValue = normalizeDeliverySettings(delivery);
  const giftWrapValue = normalizeGiftWrapSettings(giftWrap);
  return (
    <DeliverySettingsContext.Provider value={deliveryValue}>
      <GiftWrapSettingsContext.Provider value={giftWrapValue}>
        {children}
      </GiftWrapSettingsContext.Provider>
    </DeliverySettingsContext.Provider>
  );
}

export function useDeliverySettings(): DeliverySettings {
  return useContext(DeliverySettingsContext);
}

export function useGiftWrapSettings(): GiftWrapSettings {
  return useContext(GiftWrapSettingsContext);
}
