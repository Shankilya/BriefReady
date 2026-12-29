"use client";

import { useState } from "react";
import { Check, CheckSquare, Copy, Square } from "lucide-react";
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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Deliverables Checklist
          </h3>
          <p className="text-[11px] text-slate-500">
            Includes only deliverables explicitly supported by confirmed client quotes.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 cursor-pointer"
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

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
          No confirmed deliverables yet — clarify the missing scope questions before committing to deliverables.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white overflow-hidden">
          {items.map((item) => {
            const isChecked = checkedIds.has(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  className="flex w-full items-start gap-3 p-3.5 text-left transition hover:bg-slate-50 cursor-pointer"
                >
                  {isChecked ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-medium ${
                          isChecked ? "line-through text-slate-400" : "text-slate-900"
                        }`}
                      >
                        {item.label}
                      </span>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800">
                        {DECISION_DISPLAY_NAMES[item.decision] ?? item.decision}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Evidence: &ldquo;{item.quote}&rdquo;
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
