import { getPricingCatalog } from "@/lib/data";
import { PricingBuilderClient } from "@/components/PricingBuilderClient";
import { PageIntro } from "@/components/PageIntro";
import Link from "next/link";

export default async function PricingPage() {
  const { courses, bundles, plans } = await getPricingCatalog();

  return (
    <>
      <PageIntro label="Pricing" title="Choose a learning plan">
        <p>Get full access with a pass, pick a single course or build your own bundle. Pay by UPI, card or netbanking and get a GST invoice.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#bundle-builder" className="btn-forest px-5 py-2.5 text-sm">Build a bundle</a>
          <Link href="/courses" className="btn-outline border-forest bg-transparent px-5 py-2.5 text-sm">Browse single courses</Link>
        </div>
      </PageIntro>
      <div className="site-width py-12">
        <PricingBuilderClient courses={courses} bundles={bundles} plans={plans} />
      </div>
    </>
  );
}
