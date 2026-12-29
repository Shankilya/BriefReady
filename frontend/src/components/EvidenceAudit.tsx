"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { VerificationResult } from "@/types";
import { DECISION_DISPLAY_NAMES } from "@/services/api";
import { StatusBadge } from "./StatusBadge";

interface EvidenceAuditProps {
  results: VerificationResult[];
}

export function EvidenceAudit({ results }: EvidenceAuditProps) {
  const [open, setOpen] = useState(false);
  const rejectedCount = results.filter((r) => r.status === "rejected").length;

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(17,24,39,0.03)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition hover:bg-[#F7F8FA] cursor-pointer"
      >
        <div className="flex flex-wrap items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#6366F1]" />
          <span className="text-[13px] font-semibold text-[#111827]">
            Evidence Gate Audit
          </span>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10.5px] font-medium text-[#64748B] tabular-nums">
            {results.length} checked
          </span>
          {rejectedCount > 0 && (
            <span className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10.5px] font-medium text-rose-700 tabular-nums">
              {rejectedCount} rejected
            </span>
          )}
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        )}
      </button>

      {open && (
        <div className="divide-y divide-slate-100 border-t border-slate-200 animate-fade-in">
          {results.length === 0 ? (
            <p className="p-5 text-xs text-[#64748B]">
              No candidate requirements were extracted from this request.
            </p>
          ) : (
            results.map((r) => (
              <div
                key={`${r.point_index}-${r.decision}-${r.quote}`}
                className="p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[12.5px] font-semibold text-[#111827]">
                        {r.statement}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-[#64748B]">
                        {DECISION_DISPLAY_NAMES[r.decision] ?? r.decision}
                        {r.sub_part ? ` · ${r.sub_part}` : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#64748B]">
                      Quote: <span className="italic">&ldquo;{r.quote}&rdquo;</span>
                    </p>
                  </div>
                  <StatusBadge status={r.status} size="xs" />
                </div>

                <div className="mt-2.5 flex flex-wrap gap-2 text-[10.5px] font-medium">
                  {[
                    { label: "Quote", ok: r.quote_verified },
                    { label: "Numbers", ok: r.numbers_verified },
                    { label: "Dates", ok: r.dates_verified },
                    { label: "No assumptions", ok: r.assumption_check_passed },
                  ].map((check) => (
                    <span
                      key={check.label}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 ${
                        check.ok
                          ? "border-[#10B981]/25 bg-[#10B981]/10 text-[#047857]"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                      }`}
                    >
                      {check.ok ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {check.label}
                    </span>
                  ))}
                </div>

                <p className="mt-1.5 text-[11px] text-[#64748B]">
                  {r.evidence_note}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
