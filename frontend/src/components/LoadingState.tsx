"use client";

import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";

const STEPS = [
  "Extracting candidate requirements",
  "Verifying exact quotes, numbers & dates",
  "Scanning vague language & conditionals",
  "Detecting gaps across 9 decisions",
];

export function LoadingState() {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 bg-white px-6 py-16 text-center shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
      role="status"
      aria-live="polite"
    >
      <div className="relative mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#091324] text-white shadow-sm">
        <ShieldCheck className="h-6 w-6 opacity-30" />
        <Loader2 className="absolute h-7 w-7 animate-spin text-white" />
      </div>
      <h3 className="text-base font-semibold tracking-tight text-slate-900">
        Running the Evidence Gate…
      </h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
        Every extracted claim is independently checked against the client&apos;s
        exact words before anything can be marked Confirmed.
      </p>

      <div className="mt-7 grid w-full max-w-md grid-cols-1 gap-2 text-left sm:grid-cols-2">
        {STEPS.map((label, idx) => (
          <div
            key={label}
            className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-[11px] font-medium text-slate-700"
          >
            <CheckCircle2
              className={`h-3.5 w-3.5 shrink-0 ${
                idx < 2 ? "text-emerald-600" : "text-slate-400 animate-pulse-soft"
              }`}
            />
            <span className="truncate">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
