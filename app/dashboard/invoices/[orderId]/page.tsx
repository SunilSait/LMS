import { notFound } from "next/navigation";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { formatDate, formatMoney } from "@/lib/utils";
import { PrintInvoiceButton } from "@/components/PrintInvoiceButton";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const { supabase, user, profile } = await getSessionUser();
  if (!supabase || !user) notFound();

  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (!order) notFound();
  if (order.user_id !== user.id && !hasRole(profile, ["admin"])) {
    notFound();
  }

  const itemLabel =
    (order.metadata as { item_label?: string } | null)?.item_label ||
    "MAGTAN Academy Course Enrolment";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="no-print mb-4 flex justify-end">
        <PrintInvoiceButton />
      </div>

      <div className="academic-card rounded-2xl p-8 sm:p-10 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4DDD0] pb-6">
          <div>
            <div className="font-display text-2xl font-semibold text-[#1B4332]">
              MAGTAN Academy Pvt. Ltd.
            </div>
            <p className="mt-1 text-xs text-[#4E5650]">
              Tax Invoice (SAC 999293 — Online Educational Services)
            </p>
            <p className="font-mono-code mt-0.5 text-xs text-[#5A625C]">
              GSTIN: {process.env.MAGTAN_GSTIN || "27AABCM1234F1Z5"}
            </p>
          </div>
          <div className="text-right">
            <div className="font-mono-code text-sm font-bold text-[#1C211E]">
              {order.invoice_number || "PROFORMA"}
            </div>
            <div className="text-xs text-[#5A625C]">
              Date: {formatDate(order.paid_at || order.created_at)}
            </div>
            <span className="mt-1 inline-block rounded-full bg-[#E7EFEA] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#1B4332]">
              {order.status}
            </span>
          </div>
        </div>

        <div className="grid gap-4 py-6 sm:grid-cols-2 text-xs">
          <div>
            <div className="font-semibold uppercase text-[#5A625C]">Billed To</div>
            <div className="mt-1 font-semibold text-[#1C211E]">
              {order.billing_name || user.email}
            </div>
            {order.billing_state && <div className="text-[#4E5650]">{order.billing_state}</div>}
            {order.billing_gstin && (
              <div className="font-mono-code text-[#4E5650]">GSTIN: {order.billing_gstin}</div>
            )}
          </div>
          <div className="sm:text-right">
            <div className="font-semibold uppercase text-[#5A625C]">Razorpay Reference</div>
            <div className="font-mono-code mt-1 text-[#4E5650]">
              Payment: {order.razorpay_payment_id || "—"}
            </div>
            <div className="font-mono-code text-[#4E5650]">
              Order: {order.razorpay_order_id || "—"}
            </div>
          </div>
        </div>

        <table className="w-full border-t border-[#E4DDD0] text-sm">
          <thead>
            <tr className="border-b border-[#E4DDD0] text-left text-xs text-[#5A625C]">
              <th className="py-3">Description</th>
              <th className="py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[#E4DDD0]">
              <td className="py-4 font-medium text-[#1C211E]">{itemLabel}</td>
              <td className="py-4 text-right font-mono-code">
                {formatMoney(order.subtotal_minor, order.currency, { decimals: true })}
              </td>
            </tr>
            <tr className="border-b border-[#E4DDD0] text-xs text-[#4E5650]">
              <td className="py-3">
                GST ({order.gst_rate_percent}%{" "}
                {order.currency === "INR" ? "IGST / CGST+SGST" : "Zero-rated export"})
              </td>
              <td className="py-3 text-right font-mono-code">
                {formatMoney(order.gst_minor, order.currency, { decimals: true })}
              </td>
            </tr>
            <tr className="font-bold text-[#1B4332]">
              <td className="py-4">Total Paid</td>
              <td className="py-4 text-right font-mono-code text-base">
                {formatMoney(order.total_minor, order.currency, { decimals: true })}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
