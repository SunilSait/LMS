"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function QrCodeSvg({
  value,
  size = 144,
}: {
  value: string;
  size?: number;
}) {
  const [svg, setSvg] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toString(value, {
      type: "svg",
      width: size,
      margin: 1,
      color: {
        dark: "#1B4332",
        light: "#FFFFFF",
      },
    })
      .then((markup) => {
        if (active) setSvg(markup);
      })
      .catch(() => {
        if (active) setSvg("");
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!svg) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-lg border border-[#E4DDD0] bg-white text-[10px] text-[#5A625C]"
      >
        QR…
      </div>
    );
  }

  return (
    <div
      className="inline-block overflow-hidden rounded-lg border border-[#D3C9B7] bg-white p-1.5"
      style={{ width: size + 12, height: size + 12 }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
