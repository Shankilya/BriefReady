"use client";

import { CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import type { VerificationResult } from "@/types";
import { DECISION_DISPLAY_NAMES } from "@/services/api";
import { StatusBadge } from "./StatusBadge";

interface EvidenceAuditProps {
  results: VerificationResult[];
}

export function EvidenceAudit({ results }: EvidenceAuditProps) {
  const rejectedCount = results.filter((r) => r.status === "rejected").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">
              Evidence Gate Audit
            </h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 tabular-nums">
              {results.length} checked
            </span>
            {rejectedCount > 0 && (
              <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10.5px] font-semibold text-rose-700 tabular-nums">
                {rejectedCount} rejected
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Independent Python verification applied to every candidate claim
            before classification.
          </p>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center text-xs text-slate-500">
          No candidate requirements were extracted from this request.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/90 bg-white overflow-hidden">
          {results.map((r) => (
            <div
              key={`${r.point_index}-${r.decision}-${r.quote}`}
              className="p-4 text-xs transition hover:bg-slate-50/50"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-semibold text-slate-900">
                      {r.statement}
                    </span>
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600">
                      {DECISION_DISPLAY_NAMES[r.decision] ?? r.decision}
                      {r.sub_part ? ` · ${r.sub_part}` : ""}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] text-slate-600">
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
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${
                      check.ok
                        ? "border-emerald-200/80 bg-emerald-50/70 text-emerald-800"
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

              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{r.evidence_note}</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
