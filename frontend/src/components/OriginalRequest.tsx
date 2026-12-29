"use client";

import { useState } from "react";
import { AlertOctagon, Eye, HelpCircle, ShieldCheck } from "lucide-react";
import type { DecisionKey, HighlightSpan } from "@/types";
import { DECISION_DISPLAY_NAMES } from "@/services/api";

interface OriginalRequestProps {
  originalText: string;
  highlights: HighlightSpan[];
  missingDecisions: DecisionKey[];
  promptInjectionWarning: boolean;
  promptInjectionNote: string | null;
}

export function OriginalRequest({
  originalText,
  highlights,
  missingDecisions,
  promptInjectionWarning,
  promptInjectionNote,
}: OriginalRequestProps) {
  const [selectedSpan, setSelectedSpan] = useState<HighlightSpan | null>(null);

  const segments: Array<
    | { type: "text"; text: string; key: string }
    | { type: "span"; span: HighlightSpan; key: string }
  > = [];

  const sorted = [...highlights].sort((a, b) => a.start - b.start);
  let cursor = 0;
  for (const span of sorted) {
    if (
      span.start < cursor ||
      span.end > originalText.length ||
      span.start >= span.end
    ) {
      continue;
    }
    if (span.start > cursor) {
      segments.push({
        type: "text",
        text: originalText.slice(cursor, span.start),
        key: `t-${cursor}`,
      });
    }
    segments.push({
      type: "span",
      span,
      key: `s-${span.start}-${span.end}`,
    });
    cursor = span.end;
  }
  if (cursor < originalText.length) {
    segments.push({
      type: "text",
      text: originalText.slice(cursor),
      key: `t-${cursor}`,
    });
  }

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] animate-fade-in overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-[#091324]" />
          <h3 className="text-[13px] font-semibold text-slate-900">
            Highlighted Request
          </h3>
        </div>
        <div className="flex items-center gap-2.5 text-[10.5px] font-medium">
          <span className="inline-flex items-center gap-1 text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Confirmed
          </span>
          <span className="inline-flex items-center gap-1 text-amber-700">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            Unclear
          </span>
          <span className="inline-flex items-center gap-1 text-purple-700">
            <span className="h-2 w-2 rounded-full bg-purple-500" />
            Missing
          </span>
        </div>
      </div>

      <div className="p-4 space-y-3.5">
        {promptInjectionWarning && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-900">
            <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold">Embedded instruction ignored</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-rose-800">
                {promptInjectionNote ??
                  "Pasted content contained instruction-like phrases and was treated strictly as untrusted data."}
              </p>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-[13.5px] leading-[1.85] text-slate-800 whitespace-pre-wrap break-words">
          {segments.map((seg) => {
            if (seg.type === "text") {
              return <span key={seg.key}>{seg.text}</span>;
            }
            const isConfirmed = seg.span.status === "confirmed";
            const isSelected =
              selectedSpan?.start === seg.span.start &&
              selectedSpan?.end === seg.span.end;
            return (
              <mark
                key={seg.key}
                onClick={() => setSelectedSpan(isSelected ? null : seg.span)}
                title={`${seg.span.label}: ${seg.span.reason}`}
                className={`cursor-pointer rounded-md px-1 py-0.5 transition-all border-b-2 ${
                  isConfirmed
                    ? "bg-emerald-100/80 text-emerald-950 border-emerald-500 hover:bg-emerald-200/80"
                    : "bg-amber-100/85 text-amber-950 border-amber-500 hover:bg-amber-200/85"
                } ${isSelected ? "ring-2 ring-[#091324]/30 shadow-xs" : ""}`}
              >
                {seg.span.text}
              </mark>
            );
          })}
        </div>

        {selectedSpan ? (
          <div
            className={`rounded-xl border p-3 text-xs animate-fade-in ${
              selectedSpan.status === "confirmed"
                ? "border-emerald-200 bg-emerald-50/80 text-emerald-950"
                : "border-amber-200 bg-amber-50/80 text-amber-950"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" />
                {selectedSpan.label}
              </span>
              <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide tabular-nums opacity-85">
                chars {selectedSpan.start}–{selectedSpan.end}
              </span>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed opacity-90">
              {selectedSpan.reason}
            </p>
          </div>
        ) : (
          <p className="text-[11px] text-slate-400">
            Click any highlighted phrase to inspect its Evidence Gate proof.
          </p>
        )}

        {missingDecisions.length > 0 && (
          <div className="border-t border-slate-100 pt-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-purple-800">
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Missing Decisions ({missingDecisions.length})</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {missingDecisions.map((key) => (
                <span
                  key={key}
                  className="inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[11px] font-medium text-purple-800"
                >
                  {DECISION_DISPLAY_NAMES[key] ?? key}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
