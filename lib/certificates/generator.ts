import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { getR2Bucket } from "../env";
import { formatDate, getSiteUrl } from "../utils";

export interface CertificatePdfInput {
  certificateCode: string;
  studentName: string;
  courseTitle: string;
  instructorName: string;
  issuedAt: string;
  gradeLabel: string;
  hoursCompleted: number;
  verifyUrl?: string;
}

/**
 * Generates an A4 landscape warm-academic PDF certificate with a crisp vector QR
 * code rendered purely in JS (zero native canvas dependencies — Cloudflare Workers safe).
 */
export async function generateCertificatePdfBytes(
  input: CertificatePdfInput
): Promise<Uint8Array> {
  const verifyUrl =
    input.verifyUrl || `${getSiteUrl()}/verify/${encodeURIComponent(input.certificateCode)}`;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`MAGTAN Certificate — ${input.studentName} — ${input.courseTitle}`);
  pdfDoc.setAuthor("MAGTAN Academy");
  pdfDoc.setSubject(`Verified Credential ${input.certificateCode}`);

  // A4 Landscape: 841.89 x 595.28 pt
  const page = pdfDoc.addPage([841.89, 595.28]);
  const { width, height } = page.getSize();

  const paper = rgb(0.98, 0.972, 0.953); // #FAF8F3
  const ivory = rgb(0.957, 0.937, 0.902); // #F4EFE6
  const forest = rgb(0.106, 0.263, 0.196); // #1B4332
  const sage = rgb(0.322, 0.475, 0.435); // #52796F
  const brass = rgb(0.604, 0.42, 0.184); // #9A6B2F
  const charcoal = rgb(0.122, 0.141, 0.129); // #1F2421
  const muted = rgb(0.36, 0.4, 0.38);

  const serif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const serifItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);
  const sans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Background paper
  page.drawRectangle({ x: 0, y: 0, width, height, color: paper });

  // Top ivory ribbon
  page.drawRectangle({ x: 0, y: height - 92, width, height: 92, color: forest });

  // Double ornamental border
  page.drawRectangle({
    x: 24,
    y: 24,
    width: width - 48,
    height: height - 48,
    borderColor: brass,
    borderWidth: 1.5,
  });
  page.drawRectangle({
    x: 32,
    y: 32,
    width: width - 64,
    height: height - 64,
    borderColor: forest,
    borderWidth: 0.75,
  });

  // Header brand
  page.drawText("M A G T A N   A C A D E M Y", {
    x: 64,
    y: height - 50,
    size: 15,
    font: sansBold,
    color: paper,
  });
  page.drawText("CERTIFICATE OF ACHIEVEMENT", {
    x: 64,
    y: height - 72,
    size: 10,
    font: sans,
    color: rgb(0.84, 0.9, 0.87),
  });

  // Right header ID pill
  const idLabel = `CREDENTIAL ID: ${input.certificateCode}`;
  const idWidth = sansBold.widthOfTextAtSize(idLabel, 9.5);
  page.drawText(idLabel, {
    x: width - 64 - idWidth,
    y: height - 56,
    size: 9.5,
    font: sansBold,
    color: ivory,
  });

  // Body typography
  page.drawText("This is to certify that", {
    x: 64,
    y: height - 154,
    size: 14,
    font: serifItalic,
    color: muted,
  });

  const nameSize = input.studentName.length > 28 ? 34 : 42;
  page.drawText(input.studentName, {
    x: 64,
    y: height - 210,
    size: nameSize,
    font: serifBold,
    color: forest,
  });

  page.drawLine({
    start: { x: 64, y: height - 226 },
    end: { x: width - 64, y: height - 226 },
    thickness: 1,
    color: brass,
  });

  page.drawText(
    "has successfully completed all video lectures, auto-graded checkpoints, and faculty-reviewed",
    {
      x: 64,
      y: height - 262,
      size: 13.5,
      font: serif,
      color: charcoal,
    }
  );
  page.drawText("practical coursework for the engineering programme:", {
    x: 64,
    y: height - 280,
    size: 13.5,
    font: serif,
    color: charcoal,
  });

  const titleSize = input.courseTitle.length > 42 ? 22 : 27;
  page.drawText(input.courseTitle, {
    x: 64,
    y: height - 328,
    size: titleSize,
    font: serifBold,
    color: charcoal,
  });

  // Standing / Hours badge bar
  page.drawRectangle({
    x: 64,
    y: height - 386,
    width: 490,
    height: 36,
    color: ivory,
    borderColor: rgb(0.87, 0.84, 0.78),
    borderWidth: 0.75,
  });
  page.drawText(
    `Standing: ${input.gradeLabel}   |   Duration: ${input.hoursCompleted} hrs   |   Issued: ${formatDate(
      input.issuedAt
    )}`,
    {
      x: 78,
      y: height - 372,
      size: 10.5,
      font: sansBold,
      color: forest,
    }
  );

  // Instructor signature block
  page.drawLine({
    start: { x: 64, y: 118 },
    end: { x: 264, y: 118 },
    thickness: 0.8,
    color: sage,
  });
  page.drawText(input.instructorName, {
    x: 64,
    y: 126,
    size: 15,
    font: serifItalic,
    color: charcoal,
  });
  page.drawText("Lead Faculty & Examiner", {
    x: 64,
    y: 100,
    size: 9.5,
    font: sans,
    color: muted,
  });

  // Academic Director block
  page.drawLine({
    start: { x: 314, y: 118 },
    end: { x: 514, y: 118 },
    thickness: 0.8,
    color: sage,
  });
  page.drawText("MAGTAN Academic Board", {
    x: 314,
    y: 126,
    size: 14,
    font: serifBold,
    color: forest,
  });
  page.drawText("Office of the Registrar", {
    x: 314,
    y: 100,
    size: 9.5,
    font: sans,
    color: muted,
  });

  // Pure-JS Vector QR Code (bottom-right)
  const qr = QRCode.create(verifyUrl, { errorCorrectionLevel: "M" });
  const moduleCount = qr.modules.size;
  const qrSize = 116;
  const cellSize = qrSize / moduleCount;
  const qrX = width - 64 - qrSize;
  const qrY = 98;

  // Quiet zone backing
  page.drawRectangle({
    x: qrX - 8,
    y: qrY - 8,
    width: qrSize + 16,
    height: qrSize + 16,
    color: rgb(1, 1, 1),
    borderColor: brass,
    borderWidth: 1,
  });

  for (let row = 0; row < moduleCount; row += 1) {
    for (let col = 0; col < moduleCount; col += 1) {
      if (qr.modules.get(row, col)) {
        page.drawRectangle({
          x: qrX + col * cellSize,
          y: qrY + qrSize - (row + 1) * cellSize,
          width: cellSize + 0.05,
          height: cellSize + 0.05,
          color: forest,
        });
      }
    }
  }

  page.drawText("Scan to verify credential", {
    x: qrX - 6,
    y: 74,
    size: 8.5,
    font: sansBold,
    color: forest,
  });
  page.drawText(verifyUrl.replace(/^https?:\/\//, "").slice(0, 44), {
    x: qrX - 6,
    y: 62,
    size: 7,
    font: sans,
    color: muted,
  });

  return pdfDoc.save();
}

export async function generateAndStoreCertificatePdf(
  input: CertificatePdfInput
): Promise<{ pdfBytes: Uint8Array; r2Key: string | null }> {
  const pdfBytes = await generateCertificatePdfBytes(input);
  const bucket = await getR2Bucket("CERTIFICATES_BUCKET");
  if (!bucket) {
    return { pdfBytes, r2Key: null };
  }
  const r2Key = `certificates/${input.certificateCode}.pdf`;
  await bucket.put(r2Key, pdfBytes, {
    httpMetadata: {
      contentType: "application/pdf",
      cacheControl: "public, max-age=31536000, immutable",
      contentDisposition: `inline; filename="MAGTAN-${input.certificateCode}.pdf"`,
    },
    customMetadata: {
      certificateCode: input.certificateCode,
      courseTitle: input.courseTitle,
    },
  });
  return { pdfBytes, r2Key };
}
