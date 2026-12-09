"use client";

import { createContext, useContext, type ReactNode } from "react";

export interface SiteClientConfig {
  siteUrl: string;
  whatsappNumber: string | null;
  whatsappDefaultMessage: string;
  contactEmail: string;
  contactPhones: string[];
  isSignedIn: boolean;
}

const SiteContext = createContext<SiteClientConfig | null>(null);

export function SiteProvider({ value, children }: { value: SiteClientConfig; children: ReactNode }) {
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): SiteClientConfig {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside <SiteProvider>");
  return ctx;
}
