"use client";

import { useState } from "react";
import { Check, CheckSquare, Copy, Quote, Square } from "lucide-react";
import type { DeliverableItem } from "@/types";
import { DECISION_DISPLAY_NAMES } from "@/services/api";

interface DeliverablesChecklistProps {
  items: DeliverableItem[];
}

export function DeliverablesChecklist({ items }: DeliverablesChecklistProps) {
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  const toggle = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = async () => {
    const text =
      items.length === 0
        ? "No confirmed deliverables yet."
        : [
            "CONFIRMED DELIVERABLES CHECKLIST",
            ...items.map(
              (item) =>
                `- [${checkedIds.has(item.id) ? "x" : " "}] ${item.label} (evidence: "${item.quote}")`
            ),
          ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const pct =
    items.length === 0 ? 0 : Math.round((checkedIds.size / items.length) * 100);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Deliverables Checklist
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Includes only deliverables explicitly supported by confirmed client
            quotes — nothing invented.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-emerald-700">Copied checklist</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy checklist</span>
            </>
          )}
        </button>
      </div>

      {items.length > 0 && (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 mb-1.5">
            <span>
              Progress: <strong className="text-slate-900 tabular-nums">{checkedIds.size}</strong> of{" "}
              <strong className="text-slate-900 tabular-nums">{items.length}</strong> reviewed
            </span>
            <span className="tabular-nums text-emerald-700 font-semibold">{pct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center text-xs text-slate-500">
          No confirmed deliverables yet — clarify the missing scope questions
          before committing to deliverables.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200/90 bg-white overflow-hidden">
          {items.map((item) => {
            const isChecked = checkedIds.has(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  className="flex w-full items-start gap-3 p-4 text-left transition hover:bg-slate-50/70 cursor-pointer"
                >
                  {isChecked ? (
                    <CheckSquare className="mt-0.5 h-[18px] w-[18px] shrink-0 text-emerald-600" />
                  ) : (
                    <Square className="mt-0.5 h-[18px] w-[18px] shrink-0 text-slate-300" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[13.5px] font-medium ${
                          isChecked
                            ? "line-through text-slate-400"
                            : "text-slate-900"
                        }`}
                      >
                        {item.label}
                      </span>
                      <span className="rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                        {DECISION_DISPLAY_NAMES[item.decision] ?? item.decision}
                      </span>
                    </div>
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Quote className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                      <span>&ldquo;{item.quote}&rdquo;</span>
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
