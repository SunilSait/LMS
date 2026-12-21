import { getPricingCatalog } from "@/lib/data";
import { PricingBuilderClient } from "@/components/PricingBuilderClient";

export default async function PricingPage() {
  const { courses, bundles, plans } = await getPricingCatalog();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-12 max-w-3xl">
        <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
          Pricing &amp; Plans
        </div>
        <h1 className="font-display mt-2 text-4xl font-semibold tracking-tight text-[#1C211E]">
          Single courses, 3–5 course bundles, or All-Access Pass
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#4E5650]">
          Direct Razorpay billing with UPI, credit/debit cards, and netbanking. INR orders include automated GST tax invoices (18%, SAC 999293).
        </p>
      </div>

      <PricingBuilderClient courses={courses} bundles={bundles} plans={plans} />
    </div>
  );
}
