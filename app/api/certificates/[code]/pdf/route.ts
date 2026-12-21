import { NextResponse } from "next/server";
import { getCertificateByCode } from "@/lib/data";
import { getR2Bucket } from "@/lib/env";
import { generateCertificatePdfBytes } from "@/lib/certificates/generator";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const normalized = code.trim().toUpperCase();
  const { certificate } = await getCertificateByCode(normalized);

  if (!certificate) {
    return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  }

  // Prefer streaming directly from Cloudflare R2 binding if stored
  if (certificate.r2_pdf_key) {
    const bucket = await getR2Bucket("CERTIFICATES_BUCKET");
    if (bucket) {
      const obj = await bucket.get(certificate.r2_pdf_key);
      if (obj) {
        return new Response(obj.body, {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `inline; filename="MAGTAN-${certificate.certificate_code}.pdf"`,
            "Cache-Control": "public, max-age=86400",
          },
        });
      }
    }
  }

  // Pure-JS on-the-fly vector QR PDF fallback
  const origin = new URL(request.url).origin;
  const pdfBytes = await generateCertificatePdfBytes({
    certificateCode: certificate.certificate_code,
    studentName: certificate.student_name,
    courseTitle: certificate.course_title,
    instructorName: certificate.instructor_name,
    issuedAt: certificate.issued_at,
    gradeLabel: certificate.is_revoked ? "REVOKED" : certificate.grade_label,
    hoursCompleted: certificate.hours_completed,
    verifyUrl: `${origin}/verify/${encodeURIComponent(certificate.certificate_code)}`,
  });

  return new Response(pdfBytes as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="MAGTAN-${certificate.certificate_code}.pdf"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
