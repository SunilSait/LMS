import Link from "next/link";
import { AcademyLogo } from "./AcademyLogo";

const sections = [
  {
    title: "Learning",
    links: [
      ["/courses", "All courses"],
      ["/live-classes", "Live classes & replays"],
      ["/pricing", "Pricing & bundles"],
      ["/forum", "Q&A forum"],
      ["/verify", "Verify a certificate"],
    ],
  },
  {
    title: "Workspaces",
    links: [
      ["/dashboard", "Student dashboard"],
      ["/teacher", "Faculty portal"],
      ["/admin", "Admin console"],
      ["/admin/integrations", "Service health"],
    ],
  },
  {
    title: "Policies",
    links: [
      ["/privacy", "Privacy policy"],
      ["/terms", "Terms of service"],
      ["/refund-policy", "Refund policy"],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="no-print bg-[#142f27] text-[#d5dfd9]">
      <div className="site-width pt-12 pb-7">
        <div className="grid grid-cols-2 gap-x-5 gap-y-9 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <AcademyLogo inverse />
            <p className="mt-4 max-w-xs text-[15px] leading-relaxed">
              Practical software and AI courses taught by working engineers. Start with a free module.
            </p>
          </div>
          {sections.map(({ title, links }) => (
            <div key={title}>
              <h3 className="font-display text-base font-bold text-white">{title}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {links.map(([href, label]) => (
                  <li key={href}><Link href={href} className="hover:text-[#f5d499] hover:underline">{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-white/15 pt-6 text-xs text-[#b9c9c1]">
          <span>© {new Date().getFullYear()} MAGTAN Academy Pvt. Ltd. All rights reserved.</span>
          <span>UPI, cards &amp; netbanking · GST invoices available</span>
        </div>
      </div>
    </footer>
  );
}
