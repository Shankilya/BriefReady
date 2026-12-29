"use client";

import { ChevronDown, ChevronUp, Quote } from "lucide-react";
import type { DecisionEvaluation } from "@/types";
import { StatusBadge } from "./StatusBadge";

interface DecisionCardProps {
  decision: DecisionEvaluation;
  expanded: boolean;
  onToggle: () => void;
}

export function DecisionCard({
  decision,
  expanded,
  onToggle,
}: DecisionCardProps) {
  const previewText =
    decision.confirmed_points[0] ??
    decision.unclear_points[0] ??
    decision.missing_note ??
    "No details extracted.";

  return (
    <div
      className={`rounded-xl border bg-white transition ${
        expanded
          ? "border-[#6366F1]/35 shadow-[0_2px_8px_-2px_rgba(99,102,241,0.1)]"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-start justify-between gap-3 p-4 text-left cursor-pointer"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex h-5 items-center rounded px-1.5 text-[10px] font-semibold tracking-wide tabular-nums ${
                decision.is_priority_five
                  ? "bg-[#111827] text-white"
                  : "border border-slate-200 bg-slate-100 text-[#64748B]"
              }`}
            >
              P{decision.priority}
            </span>
            <h4 className="text-[13px] font-semibold text-[#111827]">
              {decision.label}
            </h4>
            <StatusBadge status={decision.status} size="xs" />
          </div>
          {!expanded && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#64748B]">
              {previewText}
            </p>
          )}
        </div>

        <span className="mt-0.5 shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-[#111827]">
          {expanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 px-4 pb-4 pt-3 space-y-3 animate-fade-in">
          {/* Content sub-parts (Text vs Images) */}
          {decision.sub_parts && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {decision.sub_parts.map((sp) => (
                <div
                  key={sp.sub_part}
                  className="rounded-lg border border-slate-200/80 bg-[#F7F8FA] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#111827]">
                      {sp.label}
                    </span>
                    <StatusBadge status={sp.status} size="xs" />
                  </div>
                  {sp.confirmed_statements.length > 0 && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#065F46]">
                      {sp.confirmed_statements.join("; ")}
                    </p>
                  )}
                  {sp.unclear_statements.length > 0 && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#B45309]">
                      Unclear: {sp.unclear_statements.join("; ")}
                    </p>
                  )}
                  {sp.status === "missing" && sp.missing_note && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#6D28D9]">
                      {sp.missing_note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Standard decision points */}
          {!decision.sub_parts && (
            <div className="space-y-2">
              {decision.confirmed_points.length > 0 && (
                <div>
                  <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#047857]">
                    Confirmed Information
                  </p>
                  <ul className="space-y-1">
                    {decision.confirmed_points.map((pt, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-xs leading-relaxed text-[#111827]"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {decision.unclear_points.length > 0 && (
                <div>
                  <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#B45309]">
                    Requires Clarification
                  </p>
                  <ul className="space-y-1">
                    {decision.unclear_points.map((pt, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-xs leading-relaxed text-[#92400E]"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F59E0B]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {decision.missing_note && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                    decision.status === "missing"
                      ? "border-[#8B5CF6]/20 bg-[#8B5CF6]/[0.06] text-[#5B21B6]"
                      : "border-[#F59E0B]/25 bg-[#F59E0B]/[0.06] text-[#92400E]"
                  }`}
                >
                  <span className="font-semibold">
                    {decision.status === "missing"
                      ? "Gap detected: "
                      : "Reason for uncertainty: "}
                  </span>
                  {decision.missing_note}
                </div>
              )}
            </div>
          )}

          {/* Supporting client quote(s) */}
          {decision.evidence_quotes.length > 0 && (
            <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B]">
                Supporting Client Quote{decision.evidence_quotes.length > 1 ? "s" : ""}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {decision.evidence_quotes.slice(0, 4).map((q, i) => (
                  <span
                    key={i}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-slate-200 bg-[#F7F8FA] px-2.5 py-1 text-[11px] text-[#111827]"
                    title={q}
                  >
                    <Quote className="h-3 w-3 shrink-0 text-[#64748B]" />
                    <span className="truncate">&ldquo;{q}&rdquo;</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
