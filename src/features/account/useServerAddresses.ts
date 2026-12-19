"use client";

import { useCallback, useEffect, useState } from "react";
import type { SavedAddress } from "@/config/checkout";

const EMPTY: SavedAddress[] = [];
type AddressInput = Omit<SavedAddress, "id">;

export function useServerAddresses(email: string) {
  const [data, setData] = useState<{ owner: string; addresses: SavedAddress[] } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!email) return;
    const controller = new AbortController();
    fetch("/api/account/addresses", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Could not load saved addresses.");
        const result = await response.json();
        if (!controller.signal.aborted) setData({ owner: email, addresses: result.addresses });
      }).catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [email]);

  const mutate = useCallback(async (action: string, id?: string, address?: AddressInput) => {
    if (!email) throw new Error("Please sign in.");
    setError("");
    try {
      const response = await fetch("/api/account/addresses", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id, address }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save the address.");
      setData({ owner: email, addresses: result.addresses });
      return (result.addresses as SavedAddress[]).find(a => a.id === result.addressId);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not save the address.";
      setError(message);
      throw new Error(message);
    }
  }, [email]);

  return { addresses: data?.owner === email ? data.addresses : EMPTY, error, mutate };
}
