"use client";

export function PrintOrderButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-full border border-line bg-white px-4 py-2 text-[13px] font-semibold text-plum shadow-soft transition-colors hover:border-brand hover:text-brand print:hidden"
    >
      🖨 Print Packing Slip
    </button>
  );
}
