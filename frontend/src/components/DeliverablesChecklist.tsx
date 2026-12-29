"use client";

import { useState } from "react";
import { Check, CheckSquare, Copy, Quote, Square } from "lucide-react";
import type { DeliverableItem } from "@/types";
import { DECISION_DISPLAY_NAMES } from "@/services/api";

interface DeliverablesChecklistProps {
  items: DeliverableItem[];
  onCopied?: (msg: string) => void;
}

export function DeliverablesChecklist({
  items,
  onCopied,
}: DeliverablesChecklistProps) {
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
      onCopied?.("Deliverables checklist copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const pct =
    items.length === 0 ? 0 : Math.round((checkedIds.size / items.length) * 100);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-[13px] font-semibold tracking-tight text-[#111827]">
            Deliverables
          </h4>
          <p className="text-[11.5px] text-[#64748B]">
            Confirmed deliverables only — backed by exact client quotes.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#111827] transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#10B981]" />
              <span className="text-[#047857]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 text-[#64748B]" />
              <span>Copy checklist</span>
            </>
          )}
        </button>
      </div>

      {items.length > 0 && (
        <div className="flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#10B981] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-[11px] font-medium text-[#64748B] tabular-nums">
            {checkedIds.size}/{items.length}
          </span>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-[#F7F8FA] p-5 text-center text-xs text-[#64748B]">
          No confirmed deliverables yet — clarify missing scope questions before
          committing to deliverables.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white overflow-hidden">
          {items.map((item) => {
            const isChecked = checkedIds.has(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  className="flex w-full items-start gap-3 px-3.5 py-3 text-left transition hover:bg-[#F7F8FA] cursor-pointer"
                >
                  {isChecked ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[13px] font-medium ${
                          isChecked
                            ? "line-through text-slate-400"
                            : "text-[#111827]"
                        }`}
                      >
                        {item.label}
                      </span>
                      <span className="rounded border border-[#10B981]/25 bg-[#10B981]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#047857]">
                        {DECISION_DISPLAY_NAMES[item.decision] ?? item.decision}
                      </span>
                    </div>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#64748B]">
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
