"use client";

export function PrintInvoiceButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn-outline px-4 py-2 text-xs"
    >
      Print / Save PDF
    </button>
  );
}
