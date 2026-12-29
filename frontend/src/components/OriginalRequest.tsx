"use client";

import { useState } from "react";
import { AlertOctagon, FileText, ShieldCheck } from "lucide-react";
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
    <div className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(17,24,39,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#64748B]" />
          <h3 className="text-[13px] font-semibold text-[#111827]">
            Original Request
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
            Unclear
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#8B5CF6]" />
            Missing
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-3.5">
        {promptInjectionWarning && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-900">
            <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold">Embedded instruction ignored</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-rose-800">
                {promptInjectionNote ??
                  "Pasted content contained instruction-like phrases and was treated strictly as untrusted data."}
              </p>
            </div>
          </div>
        )}

        <div className="rounded-lg border border-slate-200/80 bg-[#F7F8FA] p-4 text-[13.5px] leading-[1.85] text-[#111827] whitespace-pre-wrap break-words">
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
                className={`cursor-pointer rounded-[3px] px-0.5 py-[1px] transition border-b-2 box-decoration-clone ${
                  isConfirmed
                    ? "bg-[#10B981]/15 text-[#064E3B] border-[#10B981] hover:bg-[#10B981]/25"
                    : "bg-[#F59E0B]/15 text-[#78350F] border-[#F59E0B] hover:bg-[#F59E0B]/25"
                } ${isSelected ? "ring-2 ring-[#6366F1]/40" : ""}`}
              >
                {seg.span.text}
              </mark>
            );
          })}
        </div>

        {selectedSpan ? (
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-xs animate-fade-in ${
              selectedSpan.status === "confirmed"
                ? "border-[#10B981]/30 bg-[#10B981]/[0.06] text-[#065F46]"
                : "border-[#F59E0B]/35 bg-[#F59E0B]/[0.07] text-[#92400E]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" />
                {selectedSpan.label}
              </span>
              <span className="text-[10.5px] font-medium tabular-nums opacity-80">
                chars {selectedSpan.start}–{selectedSpan.end}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] leading-relaxed">
              {selectedSpan.reason}
            </p>
          </div>
        ) : (
          <p className="text-[11.5px] text-[#64748B]">
            Click any highlighted phrase above to inspect its Evidence Gate note.
          </p>
        )}

        {missingDecisions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[#6D28D9]">
              Missing:
            </span>
            {missingDecisions.map((key) => (
              <span
                key={key}
                className="inline-flex items-center rounded-md border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 px-2 py-0.5 text-[11px] font-medium text-[#6D28D9]"
              >
                {DECISION_DISPLAY_NAMES[key] ?? key}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
