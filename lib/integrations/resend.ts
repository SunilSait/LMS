import { Resend } from "resend";
import { getConfiguredSecret, getEnvValue } from "../env";
import { formatDateTime, formatMoney, getSiteUrl } from "../utils";
import type { CurrencyCode } from "../types";

async function getResendClient(): Promise<{ client: Resend; from: string } | null> {
  const apiKey = await getConfiguredSecret("RESEND_API_KEY");
  const from =
    (await getConfiguredSecret("RESEND_FROM_EMAIL")) ||
    "MAGTAN Academy <no-reply@magtan.in>";
  if (!apiKey) return null;
  return { client: new Resend(apiKey), from };
}

function wrapAcademicEmail(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:32px 16px;background:#FAF8F3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1F2421;">
    <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E3DCCF;border-radius:12px;overflow:hidden;">
      <div style="background:#1B4332;padding:24px 32px;color:#FAF8F3;">
        <div style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#C8E0D4;">MAGTAN Academy</div>
        <h1 style="margin:8px 0 0;font-size:22px;font-weight:600;line-height:1.3;">${title}</h1>
      </div>
      <div style="padding:28px 32px;font-size:15px;line-height:1.65;color:#2D3430;">
        ${bodyHtml}
      </div>
      <div style="padding:18px 32px;background:#F4EFE6;border-top:1px solid #E3DCCF;font-size:12px;color:#5E6661;">
        Sent by MAGTAN Academy. Manage notifications or exercise your DPDP data rights at <a href="${getSiteUrl()}/privacy" style="color:#1B4332;">${getSiteUrl()}/privacy</a>.
      </div>
    </div>
  </body>
</html>`;
}

export async function sendGstInvoiceEmail(params: {
  to: string;
  studentName: string;
  invoiceNumber: string;
  itemLabel: string;
  currency: CurrencyCode;
  subtotalMinor: number;
  gstMinor: number;
  totalMinor: number;
  orderId: string;
}): Promise<{ sent: boolean; id?: string; reason?: string }> {
  const resend = await getResendClient();
  if (!resend) return { sent: false, reason: "RESEND_API_KEY not configured" };

  const invoiceUrl = `${getSiteUrl()}/dashboard/invoices/${params.orderId}`;
  const html = wrapAcademicEmail(
    `Tax Invoice ${params.invoiceNumber}`,
    `
      <p>Dear ${params.studentName || "Learner"},</p>
      <p>Thank you for enrolling with MAGTAN Academy. Your payment has been confirmed and your access is now active.</p>
      <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #E3DCCF;color:#5E6661;">Description</td>
          <td style="padding:8px 0;border-bottom:1px solid #E3DCCF;text-align:right;font-weight:600;">${params.itemLabel}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #E3DCCF;color:#5E6661;">Taxable Value</td>
          <td style="padding:8px 0;border-bottom:1px solid #E3DCCF;text-align:right;">${formatMoney(params.subtotalMinor, params.currency, { decimals: true })}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #E3DCCF;color:#5E6661;">GST (${params.currency === "INR" ? "18%" : "0% export"})</td>
          <td style="padding:8px 0;border-bottom:1px solid #E3DCCF;text-align:right;">${formatMoney(params.gstMinor, params.currency, { decimals: true })}</td>
        </tr>
        <tr>
          <td style="padding:10px 0;font-weight:700;">Total Paid</td>
          <td style="padding:10px 0;text-align:right;font-weight:700;color:#1B4332;">${formatMoney(params.totalMinor, params.currency, { decimals: true })}</td>
        </tr>
      </table>
      <p><a href="${invoiceUrl}" style="display:inline-block;background:#1B4332;color:#FAF8F3;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;">Download GST Invoice</a></p>
    `
  );

  const result = await resend.client.emails.send({
    from: resend.from,
    to: params.to,
    subject: `MAGTAN Tax Invoice ${params.invoiceNumber} — Payment Confirmed`,
    html,
  });
  return { sent: true, id: result.data?.id };
}

export async function sendLiveClassReminderEmail(params: {
  to: string;
  studentName: string;
  sessionTitle: string;
  startsAt: string;
  joinUrl: string | null;
  windowLabel: "24 hours" | "1 hour";
}): Promise<{ sent: boolean; id?: string; reason?: string }> {
  const resend = await getResendClient();
  if (!resend) return { sent: false, reason: "RESEND_API_KEY not configured" };

  const fallbackPage = `${getSiteUrl()}/live-classes`;
  const html = wrapAcademicEmail(
    `Live Class Reminder — Starts in ${params.windowLabel}`,
    `
      <p>Hello ${params.studentName || "Learner"},</p>
      <p>Your scheduled Zoom Pro live batch begins in <strong>${params.windowLabel}</strong>:</p>
      <div style="background:#F4EFE6;border:1px solid #E3DCCF;border-radius:8px;padding:16px 20px;margin:18px 0;">
        <div style="font-weight:600;color:#1F2421;">${params.sessionTitle}</div>
        <div style="margin-top:4px;font-size:14px;color:#525954;">${formatDateTime(params.startsAt)}</div>
      </div>
      <p><a href="${params.joinUrl || fallbackPage}" style="display:inline-block;background:#1B4332;color:#FAF8F3;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;">Open Live Class Room</a></p>
      <p style="font-size:13px;color:#5E6661;">Can’t make it live? Every session replay is moved to Bunny Stream with captions shortly after the class concludes.</p>
    `
  );
  const result = await resend.client.emails.send({
    from: resend.from,
    to: params.to,
    subject: `Reminder (${params.windowLabel}): ${params.sessionTitle}`,
    html,
  });
  return { sent: true, id: result.data?.id };
}

export async function sendCertificateIssuedEmail(params: {
  to: string;
  studentName: string;
  courseTitle: string;
  certificateCode: string;
  verifyUrl: string;
  pdfUrl: string;
}): Promise<{ sent: boolean; id?: string; reason?: string }> {
  const resend = await getResendClient();
  if (!resend) return { sent: false, reason: "RESEND_API_KEY not configured" };

  const html = wrapAcademicEmail(
    "Your MAGTAN Certificate Is Ready",
    `
      <p>Congratulations ${params.studentName},</p>
      <p>You have earned your verified certificate for <strong>${params.courseTitle}</strong>.</p>
      <p>Credential ID: <code style="background:#F4EFE6;padding:3px 6px;border-radius:4px;">${params.certificateCode}</code></p>
      <p style="margin-top:20px;">
        <a href="${params.pdfUrl}" style="display:inline-block;background:#1B4332;color:#FAF8F3;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;margin-right:10px;">Download PDF</a>
        <a href="${params.verifyUrl}" style="display:inline-block;border:1px solid #1B4332;color:#1B4332;padding:9px 18px;border-radius:8px;text-decoration:none;font-weight:600;">Verify Online</a>
      </p>
    `
  );
  const result = await resend.client.emails.send({
    from: resend.from,
    to: params.to,
    subject: `Certificate Issued: ${params.courseTitle} (${params.certificateCode})`,
    html,
  });
  return { sent: true, id: result.data?.id };
}

export async function sendProjectGradedEmail(params: {
  to: string;
  studentName: string;
  projectTitle: string;
  scorePoints: number;
  passScorePoints: number;
  feedback: string;
  courseSlug: string;
  projectId: string;
}): Promise<{ sent: boolean; id?: string; reason?: string }> {
  const resend = await getResendClient();
  if (!resend) return { sent: false, reason: "RESEND_API_KEY not configured" };
  const entity = (await getEnvValue("MAGTAN_LEGAL_ENTITY")) || "MAGTAN Academy";
  const passed = params.scorePoints >= params.passScorePoints;
  const html = wrapAcademicEmail(
    passed ? "Project Graded — Passed" : "Project Review — Revision Requested",
    `
      <p>Hi ${params.studentName},</p>
      <p>Faculty have finished reviewing your submission for <strong>${params.projectTitle}</strong>.</p>
      <p><strong>Score:</strong> ${params.scorePoints} / 100 (passing threshold: ${params.passScorePoints})</p>
      <blockquote style="border-left:3px solid #1B4332;margin:16px 0;padding:8px 16px;background:#F4EFE6;">${params.feedback}</blockquote>
      <p><a href="${getSiteUrl()}/learn/${params.courseSlug}/project/${params.projectId}" style="display:inline-block;background:#1B4332;color:#FAF8F3;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;">View Full Rubric</a></p>
      <p style="font-size:13px;color:#5E6661;">— ${entity} Faculty Team</p>
    `
  );
  const result = await resend.client.emails.send({
    from: resend.from,
    to: params.to,
    subject: `Graded: ${params.projectTitle} (${params.scorePoints}/100)`,
    html,
  });
  return { sent: true, id: result.data?.id };
}
