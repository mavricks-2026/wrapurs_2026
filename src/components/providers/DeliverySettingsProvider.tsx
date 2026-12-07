"use client";

import { createContext, useContext } from "react";
import { site } from "@/config/site";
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
const StoreWhatsAppContext = createContext<string>(site.contact.whatsapp);

export function DeliverySettingsProvider({
  delivery,
  giftWrap,
  whatsapp,
  children,
}: {
  delivery?: Partial<DeliverySettings> | null;
  giftWrap?: Partial<GiftWrapSettings> | null;
  whatsapp?: string | null;
  children: React.ReactNode;
}) {
  const deliveryValue = normalizeDeliverySettings(delivery);
  const giftWrapValue = normalizeGiftWrapSettings(giftWrap);
  const whatsappValue = whatsapp?.trim() || site.contact.whatsapp;
  return (
    <DeliverySettingsContext.Provider value={deliveryValue}>
      <GiftWrapSettingsContext.Provider value={giftWrapValue}>
        <StoreWhatsAppContext.Provider value={whatsappValue}>
          {children}
        </StoreWhatsAppContext.Provider>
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

export function useStoreWhatsApp(): string {
  return useContext(StoreWhatsAppContext);
}
