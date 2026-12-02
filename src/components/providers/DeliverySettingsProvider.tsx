"use client";

import { createContext, useContext } from "react";
import {
  DEFAULT_DELIVERY_SETTINGS,
  normalizeDeliverySettings,
  type DeliverySettings,
} from "@/lib/delivery";

const DeliverySettingsContext = createContext<DeliverySettings>(DEFAULT_DELIVERY_SETTINGS);

export function DeliverySettingsProvider({
  delivery,
  children,
}: {
  delivery?: Partial<DeliverySettings> | null;
  children: React.ReactNode;
}) {
  const value = normalizeDeliverySettings(delivery);
  return (
    <DeliverySettingsContext.Provider value={value}>
      {children}
    </DeliverySettingsContext.Provider>
  );
}

export function useDeliverySettings(): DeliverySettings {
  return useContext(DeliverySettingsContext);
}
