"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { CurrencyCode } from "@/lib/types";
import { formatMoney } from "@/lib/utils";

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (next: CurrencyCode) => void;
  formatPrice: (priceInrPaise: number, _priceUsdCents?: number, decimals?: boolean) => string;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "INR",
  setCurrency: () => {},
  formatPrice: (inr, _usd, decimals) => formatMoney(inr, "INR", { decimals }),
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const value: CurrencyContextValue = {
    currency: "INR",
    setCurrency: () => {},
    formatPrice: (priceInrPaise, _priceUsdCents, decimals = false) =>
      formatMoney(priceInrPaise, "INR", { decimals }),
  };

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
