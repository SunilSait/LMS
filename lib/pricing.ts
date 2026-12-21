import type { CurrencyCode, PurchaseType } from "./types";

export const GST_RATE_PERCENT = 18;

export interface QuoteBreakdown {
  currency: CurrencyCode;
  subtotalMinor: number;
  discountMinor: number;
  taxableMinor: number;
  gstRatePercent: number;
  gstMinor: number;
  totalMinor: number;
  discountPercent: number;
}

export function getBundleDiscountPercent(courseCount: number): number {
  if (courseCount >= 5) return 30;
  if (courseCount === 4) return 25;
  if (courseCount === 3) return 20;
  return 0;
}

export function calculateOrderQuote(params: {
  purchaseType: PurchaseType;
  currency: CurrencyCode;
  coursePricesMinor: number[];
  overrideSubtotalMinor?: number;
  overrideDiscountPercent?: number;
}): QuoteBreakdown {
  const { purchaseType, currency, coursePricesMinor } = params;
  const rawSubtotal =
    params.overrideSubtotalMinor ??
    coursePricesMinor.reduce((acc, price) => acc + Math.max(0, Math.round(price)), 0);

  let discountPercent = params.overrideDiscountPercent ?? 0;
  if (purchaseType === "bundle" && params.overrideDiscountPercent === undefined) {
    discountPercent = getBundleDiscountPercent(coursePricesMinor.length);
  }

  const discountMinor = Math.round((rawSubtotal * discountPercent) / 100);
  const taxableMinor = Math.max(0, rawSubtotal - discountMinor);

  // India GST (18% SAC 999293) applies to INR domestic invoices; USD export of services is zero-rated
  const gstRatePercent = currency === "INR" ? GST_RATE_PERCENT : 0;
  const gstMinor = Math.round((taxableMinor * gstRatePercent) / 100);
  const totalMinor = taxableMinor + gstMinor;

  return {
    currency,
    subtotalMinor: rawSubtotal,
    discountMinor,
    taxableMinor,
    gstRatePercent,
    gstMinor,
    totalMinor,
    discountPercent,
  };
}

export function convertInrPaiseToUsdCents(inrPaise: number): number {
  const rate = Number(
    (typeof process !== "undefined" ? process.env.NEXT_PUBLIC_USD_RATE : undefined) || 84
  );
  const usd = inrPaise / 100 / (Number.isFinite(rate) && rate > 0 ? rate : 84);
  return Math.max(100, Math.round(usd) * 100);
}
