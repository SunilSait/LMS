import Link from "next/link";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
} from "lucide-react";
import { getCertificateByCode } from "@/lib/data";
import { buildLinkedInCertificationUrl, formatDate, getSiteUrl } from "@/lib/utils";
import { QrCodeSvg } from "@/components/QrCodeSvg";
import { VerifySearchForm } from "@/components/VerifySearchForm";

export default async function VerifyCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decoded = decodeURIComponent(code).trim().toUpperCase();
  const { certificate } = await getCertificateByCode(decoded);

  if (!certificate) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="academic-card rounded-3xl p-8 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-[#82561F]" />
          <h1 className="font-display mt-4 text-3xl font-semibold text-[#1C211E]">
            Credential not found
          </h1>
          <p className="mt-2 text-sm text-[#4E5650]">
            No certificate matches{" "}
            <code className="font-mono-code rounded bg-[#F3EDE2] px-1.5 py-0.5 text-xs">
              {decoded}
            </code>
            . Check for typos or scan the QR code again.
          </p>
          <div className="mx-auto mt-6 max-w-md text-left">
            <VerifySearchForm initialCode={decoded} />
          </div>
        </div>
      </div>
    );
  }

  const verifyUrl = `${getSiteUrl()}/verify/${encodeURIComponent(
    certificate.certificate_code
  )}`;
  const pdfUrl = `/api/certificates/${encodeURIComponent(certificate.certificate_code)}/pdf`;
  const linkedInUrl = buildLinkedInCertificationUrl({
    courseTitle: certificate.course_title,
    certificateCode: certificate.certificate_code,
    issuedAt: certificate.issued_at,
    verifyUrl,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div
        className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-sm font-semibold ${
          certificate.is_revoked
            ? "border-[#E6C7C2] bg-[#FBF2F0] text-[#7A271A]"
            : "border-[#B7D4C3] bg-[#E7EFEA] text-[#1B4332]"
        }`}
      >
        <div className="flex items-center gap-2">
          {certificate.is_revoked ? (
            <AlertTriangle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          <span>
            {certificate.is_revoked
              ? "This certificate has been revoked"
              : "Authentic MAGTAN Academy Credential — Verified Online"}
          </span>
        </div>
        <span className="font-mono-code text-xs">{certificate.certificate_code}</span>
      </div>

      {/* Rendered Academic Diploma Preview */}
      <div className="academic-card overflow-hidden rounded-3xl border-2 border-[#9A6B2F]/40 bg-[#FAF8F3]">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#1B4332] px-8 py-5 text-[#FAF8F3]">
          <div className="flex items-center gap-3">
            <Award className="h-6 w-6 text-[#F6EFE2]" />
            <div>
              <div className="text-[11px] font-semibold tracking-[0.2em] text-[#C8E0D4] uppercase">
                MAGTAN Academy
              </div>
              <div className="font-display text-lg font-medium">
                Certificate of Achievement
              </div>
            </div>
          </div>
          <div className="font-mono-code text-xs text-[#F6EFE2]">
            ID: {certificate.certificate_code}
          </div>
        </div>

        <div className="grid gap-8 p-8 sm:grid-cols-12 sm:p-10">
          <div className="sm:col-span-8">
            <p className="font-display text-sm italic text-[#4E5650]">
              This is to certify that
            </p>
            <h1 className="font-display mt-2 text-3xl font-semibold text-[#1B4332] sm:text-4xl">
              {certificate.student_name}
            </h1>
            <div className="my-4 h-px bg-[#9A6B2F]/40" />
            <p className="text-sm text-[#4E5650]">
              successfully completed all coursework, auto-marked checkpoints, and faculty-graded capstone requirements for:
            </p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-[#1C211E]">
              {certificate.course_title}
            </h2>

            <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-[#E4DDD0] bg-[#FFFFFF] p-4 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-[#5A625C]">Issued</dt>
                <dd className="mt-0.5 font-semibold text-[#1C211E]">
                  {formatDate(certificate.issued_at)}
                </dd>
              </div>
              <div>
                <dt className="text-[#5A625C]">Standing</dt>
                <dd className="mt-0.5 font-semibold text-[#1B4332]">
                  {certificate.is_revoked ? "Revoked" : certificate.grade_label}
                </dd>
              </div>
              <div>
                <dt className="text-[#5A625C]">Examiner</dt>
                <dd className="mt-0.5 font-semibold text-[#1C211E]">
                  {certificate.instructor_name}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col items-center justify-center sm:col-span-4">
            <QrCodeSvg value={verifyUrl} size={148} />
            <p className="mt-2 text-center text-[11px] text-[#4E5650]">
              Scan to verify directly on MAGTAN
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <a href={pdfUrl} className="btn-forest px-5 py-2.5 text-sm">
          <Download className="h-4 w-4" />
          Download QR PDF
        </a>
        <a
          href={linkedInUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-outline px-5 py-2.5 text-sm"
        >
          <ExternalLink className="h-4 w-4 text-[#1B4332]" />
          Add to LinkedIn Profile
        </a>
        <Link href="/verify" className="text-sm font-semibold text-[#1B4332] hover:underline ml-auto">
          Check another credential &rarr;
        </Link>
      </div>
    </div>
  );
}
