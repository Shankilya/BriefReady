"use client";

import { Quote } from "lucide-react";
import type { DecisionEvaluation } from "@/types";
import { StatusBadge } from "./StatusBadge";

interface DecisionCardProps {
  decision: DecisionEvaluation;
}

export function DecisionCard({ decision }: DecisionCardProps) {
  const borderClass =
    decision.status === "confirmed"
      ? "border-emerald-200/90"
      : decision.status === "unclear"
        ? "border-amber-200/90"
        : "border-purple-200/90";

  return (
    <div className={`rounded-xl border ${borderClass} bg-white p-3.5 shadow-2xs transition hover:shadow-xs`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-xs font-semibold text-slate-900">{decision.label}</h4>
            {decision.is_priority_five && (
              <span className="rounded bg-[#0B1528]/8 px-1.5 py-0.5 text-[10px] font-semibold text-[#0B1528]">
                P{decision.priority}
              </span>
            )}
          </div>
        </div>
        <StatusBadge status={decision.status} size="xs" />
      </div>

      {/* Content sub-parts (Text vs Images) */}
      {decision.sub_parts && (
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {decision.sub_parts.map((sp) => (
            <div
              key={sp.sub_part}
              className="rounded-lg border border-slate-100 bg-slate-50/80 p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-700">
                  {sp.label}
                </span>
                <StatusBadge status={sp.status} size="xs" />
              </div>
              {sp.confirmed_statements.length > 0 && (
                <p className="mt-1.5 text-[11px] text-emerald-900">
                  {sp.confirmed_statements.join("; ")}
                </p>
              )}
              {sp.unclear_statements.length > 0 && (
                <p className="mt-1 text-[11px] text-amber-800">
                  Unclear: {sp.unclear_statements.join("; ")}
                </p>
              )}
              {sp.status === "missing" && sp.missing_note && (
                <p className="mt-1 text-[11px] text-purple-800">{sp.missing_note}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Standard decision points */}
      {!decision.sub_parts && (
        <div className="mt-2 space-y-1.5">
          {decision.confirmed_points.length > 0 && (
            <ul className="space-y-1">
              {decision.confirmed_points.map((pt, i) => (
                <li key={i} className="text-xs text-slate-800 flex items-start gap-1.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          )}

          {decision.unclear_points.length > 0 && (
            <ul className="space-y-1">
              {decision.unclear_points.map((pt, i) => (
                <li key={i} className="text-xs text-amber-900 flex items-start gap-1.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          )}

          {decision.status === "missing" && decision.missing_note && (
            <p className="text-xs text-purple-800">{decision.missing_note}</p>
          )}
        </div>
      )}

      {decision.evidence_quotes.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
          {decision.evidence_quotes.slice(0, 4).map((q, i) => (
            <span
              key={i}
              className="inline-flex max-w-full items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600"
              title={q}
            >
              <Quote className="h-2.5 w-2.5 shrink-0 text-slate-400" />
              <span className="truncate">&ldquo;{q}&rdquo;</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
