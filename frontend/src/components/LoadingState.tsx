"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

const PROGRESS_STEPS = [
  "Extracting candidate requirements from request",
  "Running Evidence Gate quote, number & date checks",
  "Detecting vague expressions & conditional phrasing",
  "Evaluating gaps across all 9 project decisions",
];

export function LoadingState() {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStepIdx((prev) => (prev < PROGRESS_STEPS.length - 1 ? prev + 1 : prev));
    }, 900);
    return () => clearInterval(id);
  }, []);

  const progressPct = Math.round(((stepIdx + 1) / PROGRESS_STEPS.length) * 100);

  return (
    <div className="space-y-5 animate-fade-in" role="status" aria-live="polite">
      {/* Animated progress header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(17,24,39,0.03)]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Loader2 className="h-4 w-4 animate-spin text-[#6366F1]" />
            <h3 className="text-sm font-semibold text-[#111827]">
              Analysing request & verifying evidence…
            </h3>
          </div>
          <span className="text-xs font-medium text-[#64748B] tabular-nums">
            {progressPct}%
          </span>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#6366F1] transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PROGRESS_STEPS.map((label, i) => (
            <div
              key={label}
              className={`flex items-center gap-2 text-xs transition ${
                i <= stepIdx ? "text-[#111827]" : "text-slate-400"
              }`}
            >
              {i < stepIdx ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
              ) : i === stepIdx ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#6366F1]" />
              ) : (
                <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-200" />
              )}
              <span className="truncate">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Matching skeleton for Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded skeleton" />
              <div className="h-8 w-8 rounded-lg skeleton" />
            </div>
            <div className="h-8 w-12 rounded skeleton" />
            <div className="h-3 w-4/5 rounded skeleton" />
          </div>
        ))}
      </div>

      {/* Matching skeleton for Main Grid + Questions */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="h-4 w-40 rounded skeleton" />
            <div className="h-3 w-full rounded skeleton" />
            <div className="h-3 w-11/12 rounded skeleton" />
            <div className="h-3 w-2/3 rounded skeleton" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
              >
                <div className="h-3.5 w-28 rounded skeleton" />
                <div className="h-3 w-full rounded skeleton" />
                <div className="h-3 w-3/4 rounded skeleton" />
              </div>
            ))}
          </div>
        </div>
        <div className="xl:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="h-4 w-32 rounded skeleton" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-lg border border-slate-100 p-3 space-y-2">
              <div className="h-3 w-full rounded skeleton" />
              <div className="h-3 w-2/3 rounded skeleton" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
