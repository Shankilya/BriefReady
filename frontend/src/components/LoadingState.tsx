"use client";

import { Loader2, ShieldCheck } from "lucide-react";

export function LoadingState() {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-xs"
      role="status"
      aria-live="polite"
    >
      <div className="relative mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#0B1528]/5 text-[#0B1528]">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">
        Verifying every requirement against evidence…
      </h3>
      <p className="mt-1.5 max-w-md text-xs text-slate-500">
        Extracting candidate points, verifying verbatim quotes, checking numbers
        and dates, scanning vague language, and detecting missing decisions.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-2 text-[11px] font-medium text-slate-600">
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          Quote verification
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1">
          <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
          Vague-term check
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1">
          <ShieldCheck className="h-3.5 w-3.5 text-purple-600" />
          9-decision gap scan
        </span>
      </div>
    </div>
  );
}
