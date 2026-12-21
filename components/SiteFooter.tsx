import Link from "next/link";
import { BookOpen } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="no-print border-t border-[#E4DDD0] bg-[#F3EDE2]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1B4332] text-[#FAF8F3]">
                <BookOpen className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-semibold text-[#1C211E]">
                MAGTAN Academy
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#4E5650]">
              Direct-to-engineer online courses authored exclusively by our faculty.
              Module 1 is free after sign-up.
            </p>
            <p className="mt-3 text-xs text-[#5A625C]">
              GST Invoices issued on every INR enrolment (SAC 999293).
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-[0.12em] text-[#1B4332] uppercase">
              Learning
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#4E5650]">
              <li><Link href="/courses" className="hover:text-[#1B4332]">All Courses</Link></li>
              <li><Link href="/pricing" className="hover:text-[#1B4332]">Bundles & All-Access Pass</Link></li>
              <li><Link href="/live-classes" className="hover:text-[#1B4332]">Live Zoom Batches</Link></li>
              <li><Link href="/forum" className="hover:text-[#1B4332]">Question Forum</Link></li>
              <li><Link href="/verify" className="hover:text-[#1B4332]">Verify a Certificate</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-[0.12em] text-[#1B4332] uppercase">
              Portals
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#4E5650]">
              <li><Link href="/dashboard" className="hover:text-[#1B4332]">Student Dashboard</Link></li>
              <li><Link href="/teacher" className="hover:text-[#1B4332]">Teacher & Assistant</Link></li>
              <li><Link href="/admin" className="hover:text-[#1B4332]">Owner / Admin Console</Link></li>
              <li><Link href="/admin/integrations" className="hover:text-[#1B4332]">Service Health & Setup</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-[0.12em] text-[#1B4332] uppercase">
              Legal & Trust
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#4E5650]">
              <li><Link href="/privacy" className="hover:text-[#1B4332]">Privacy Policy (DPDP Act)</Link></li>
              <li><Link href="/terms" className="hover:text-[#1B4332]">Terms of Service</Link></li>
              <li><Link href="/refund-policy" className="hover:text-[#1B4332]">Refund Policy</Link></li>
            </ul>
            <p className="mt-4 text-xs text-[#5A625C]">
              Hosted on Cloudflare Workers · Payments by Razorpay · Videos via Bunny Stream
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#E4DDD0] pt-6 text-xs text-[#5A625C] sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} MAGTAN Academy Pvt. Ltd. All rights reserved.</span>
          <span>Single-publisher platform · UPI, Cards & Netbanking</span>
        </div>
      </div>
    </footer>
  );
}
