"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, ShieldCheck, XCircle } from "lucide-react";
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
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition hover:bg-slate-50 cursor-pointer"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#0B1528]" />
          <span className="text-xs font-semibold text-slate-900">
            Evidence Gate Audit ({results.length} checked)
          </span>
          {rejectedCount > 0 && (
            <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
              {rejectedCount} rejected
            </span>
          )}
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-slate-500" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-500" />
        )}
      </button>

      {open && (
        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {results.length === 0 ? (
            <p className="p-4 text-xs text-slate-500">
              No candidate requirements were extracted from this request.
            </p>
          ) : (
            results.map((r) => (
              <div key={`${r.point_index}-${r.decision}-${r.quote}`} className="p-3.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {r.statement}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                        {DECISION_DISPLAY_NAMES[r.decision] ?? r.decision}
                        {r.sub_part ? ` · ${r.sub_part}` : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">
                      Quote: &ldquo;{r.quote}&rdquo;
                    </p>
                  </div>
                  <StatusBadge status={r.status} size="xs" />
                </div>

                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-medium">
                  <span className={`inline-flex items-center gap-1 ${r.quote_verified ? "text-emerald-700" : "text-rose-700"}`}>
                    {r.quote_verified ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                    Quote
                  </span>
                  <span className={`inline-flex items-center gap-1 ${r.numbers_verified ? "text-emerald-700" : "text-rose-700"}`}>
                    {r.numbers_verified ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                    Numbers
                  </span>
                  <span className={`inline-flex items-center gap-1 ${r.dates_verified ? "text-emerald-700" : "text-rose-700"}`}>
                    {r.dates_verified ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                    Dates
                  </span>
                  <span className={`inline-flex items-center gap-1 ${r.assumption_check_passed ? "text-emerald-700" : "text-rose-700"}`}>
                    {r.assumption_check_passed ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                    No assumptions
                  </span>
                </div>

                <p className="mt-1.5 text-[11px] text-slate-500">{r.evidence_note}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
