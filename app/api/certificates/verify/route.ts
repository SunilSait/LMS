import { NextResponse } from "next/server";
import { getCertificateByCode } from "@/lib/data";
import { buildLinkedInCertificationUrl, getSiteUrl } from "@/lib/utils";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code")?.trim();
  if (!code) {
    return NextResponse.json({ error: "Provide a certificate code query parameter." }, { status: 400 });
  }

  const { certificate, isLiveDb } = await getCertificateByCode(code);
  if (!certificate) {
    return NextResponse.json(
      { valid: false, error: "No MAGTAN certificate matches that credential code." },
      { status: 404 }
    );
  }

  const verifyUrl = `${getSiteUrl(url.origin)}/verify/${encodeURIComponent(
    certificate.certificate_code
  )}`;
  return NextResponse.json({
    valid: !certificate.is_revoked,
    isLiveDb,
    certificate,
    verifyUrl,
    pdfUrl: `${url.origin}/api/certificates/${encodeURIComponent(
      certificate.certificate_code
    )}/pdf`,
    linkedInUrl: buildLinkedInCertificationUrl({
      courseTitle: certificate.course_title,
      certificateCode: certificate.certificate_code,
      issuedAt: certificate.issued_at,
      verifyUrl,
    }),
  });
}
