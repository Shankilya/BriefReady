"use client";

import { useState } from "react";
import { Check, Copy, MessageSquareText, SendHorizontal } from "lucide-react";
import type { ClientQuestion } from "@/types";
import { DECISION_DISPLAY_NAMES } from "@/services/api";
import { StatusBadge } from "./StatusBadge";

interface ClientQuestionsProps {
  questions: ClientQuestion[];
}

export function ClientQuestions({ questions }: ClientQuestionsProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const copySingle = async (q: ClientQuestion) => {
    try {
      await navigator.clipboard.writeText(q.question);
      setCopiedId(q.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const copyAll = async () => {
    const body = [
      "Hi! Before we get started, could you confirm a few quick details?",
      "",
      ...questions.map((q) => `${q.priority}. ${q.question}`),
      "",
      "Thanks!",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(body);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquareText className="h-4 w-4 text-[#0B1528]" />
          <h2 className="text-sm font-semibold text-slate-900">
            Client Questions
          </h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            {questions.length}/5
          </span>
        </div>

        {questions.length > 0 && (
          <button
            type="button"
            onClick={copyAll}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1528] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#172B4D] cursor-pointer"
          >
            {copiedAll ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-300" />
                <span>Copied all</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy all</span>
              </>
            )}
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        {questions.length === 0 ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-center text-xs text-emerald-900">
            All core decisions appear clearly confirmed — no follow-up questions needed right now.
          </div>
        ) : (
          <ol className="space-y-2.5">
            {questions.map((q) => {
              const isCopied = copiedId === q.id;
              return (
                <li
                  key={q.id}
                  className="group rounded-xl border border-slate-200 bg-slate-50/50 p-3 transition hover:border-slate-300 hover:bg-white"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0B1528] text-xs font-semibold text-white">
                      {q.priority}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium leading-relaxed text-slate-900">
                        {q.question}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={q.targets_status} size="xs" />
                          <span className="text-[10px] font-medium text-slate-500">
                            {DECISION_DISPLAY_NAMES[q.decision] ?? q.decision}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => copySingle(q)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
                        {q.reason}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
          <SendHorizontal className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span>Review before sending — BriefReady never messages clients automatically.</span>
        </div>
      </div>
    </div>
  );
}
