"use client";

import { useEffect } from "react";
import { SessionProvider } from "next-auth/react";

/**
 * AuthProvider — exposes the Auth.js session to client components
 * (`useSession()`), which the header menu and account pages rely on.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    try { localStorage.removeItem("wrapurs-orders"); } catch { /* storage can be disabled */ }
  }, []);
  return <SessionProvider>{children}</SessionProvider>;
}
