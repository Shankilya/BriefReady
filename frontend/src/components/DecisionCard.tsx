"use client";

import { Quote } from "lucide-react";
import type { DecisionEvaluation } from "@/types";
import { StatusBadge } from "./StatusBadge";

interface DecisionCardProps {
  decision: DecisionEvaluation;
}

export function DecisionCard({ decision }: DecisionCardProps) {
  const accentClass =
    decision.status === "confirmed"
      ? "border-l-emerald-500"
      : decision.status === "unclear"
        ? "border-l-amber-400"
        : "border-l-purple-500";

  return (
    <div
      className={`rounded-xl border border-slate-200/90 border-l-[3px] ${accentClass} bg-white p-4 transition hover:border-slate-300`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          {decision.is_priority_five && (
            <span className="inline-flex h-5 items-center rounded bg-[#091324] px-1.5 text-[10px] font-semibold tracking-wide text-white tabular-nums">
              P{decision.priority}
            </span>
          )}
          <h4 className="text-[13px] font-semibold text-slate-900">
            {decision.label}
          </h4>
        </div>
        <StatusBadge status={decision.status} size="xs" />
      </div>

      {/* Content sub-parts (Text vs Images) */}
      {decision.sub_parts && (
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {decision.sub_parts.map((sp) => (
            <div
              key={sp.sub_part}
              className={`rounded-xl border p-3 ${
                sp.status === "confirmed"
                  ? "border-emerald-200/80 bg-emerald-50/40"
                  : sp.status === "unclear"
                    ? "border-amber-200/80 bg-amber-50/40"
                    : "border-purple-200/80 bg-purple-50/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-slate-800">
                  {sp.label}
                </span>
                <StatusBadge status={sp.status} size="xs" />
              </div>
              {sp.confirmed_statements.length > 0 && (
                <p className="mt-2 text-[11.5px] leading-relaxed text-emerald-950">
                  {sp.confirmed_statements.join("; ")}
                </p>
              )}
              {sp.unclear_statements.length > 0 && (
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-amber-900">
                  Unclear: {sp.unclear_statements.join("; ")}
                </p>
              )}
              {sp.status === "missing" && sp.missing_note && (
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-purple-900">
                  {sp.missing_note}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Standard decision points */}
      {!decision.sub_parts && (
        <div className="mt-2.5 space-y-1.5">
          {decision.confirmed_points.length > 0 && (
            <ul className="space-y-1">
              {decision.confirmed_points.map((pt, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-[12.5px] leading-relaxed text-slate-800"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          )}

          {decision.unclear_points.length > 0 && (
            <ul className="space-y-1">
              {decision.unclear_points.map((pt, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-[12.5px] leading-relaxed text-amber-950"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          )}

          {decision.status === "missing" && decision.missing_note && (
            <p className="text-[12.5px] leading-relaxed text-purple-900">
              {decision.missing_note}
            </p>
          )}
        </div>
      )}

      {decision.evidence_quotes.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
          {decision.evidence_quotes.slice(0, 4).map((q, i) => (
            <span
              key={i}
              className="inline-flex max-w-full items-center gap-1 rounded-md border border-slate-200/70 bg-slate-50 px-2 py-0.5 text-[10.5px] text-slate-600"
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
