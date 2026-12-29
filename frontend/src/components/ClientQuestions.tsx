"use client";

import { useState } from "react";
import { Check, Copy, Eye, MessageSquareText, SendHorizontal } from "lucide-react";
import type { ClientQuestion } from "@/types";
import { DECISION_DISPLAY_NAMES } from "@/services/api";
import { StatusBadge } from "./StatusBadge";

interface ClientQuestionsProps {
  questions: ClientQuestion[];
}

export function ClientQuestions({ questions }: ClientQuestionsProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const formattedMessage = [
    "Hi! Before we get started, could you confirm a few quick details?",
    "",
    ...questions.map((q) => `${q.priority}. ${q.question}`),
    "",
    "Thanks!",
  ].join("\n");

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
    try {
      await navigator.clipboard.writeText(formattedMessage);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-b from-slate-50/70 to-white px-4 py-3.5">
        <div className="flex items-center gap-2">
          <MessageSquareText className="h-4 w-4 text-[#091324]" />
          <h2 className="text-[13px] font-semibold text-slate-900">
            Client Questions
          </h2>
          <span className="rounded-full bg-[#091324]/8 px-2 py-0.5 text-[10.5px] font-semibold text-[#091324] tabular-nums">
            {questions.length}/5
          </span>
        </div>

        {questions.length > 0 && (
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <Eye className="h-3 w-3" />
            <span>{showPreview ? "List" : "Preview"}</span>
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        {questions.length === 0 ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center text-xs leading-relaxed text-emerald-900">
            All core decisions appear clearly confirmed — no follow-up questions
            needed right now.
          </div>
        ) : showPreview ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-[12.5px] leading-relaxed text-slate-800 whitespace-pre-wrap">
            {formattedMessage}
          </div>
        ) : (
          <ol className="space-y-2.5">
            {questions.map((q) => {
              const isCopied = copiedId === q.id;
              return (
                <li
                  key={q.id}
                  className="group rounded-xl border border-slate-200/90 bg-slate-50/40 p-3.5 transition hover:border-slate-300 hover:bg-white hover:shadow-2xs"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#091324] text-[11px] font-semibold text-white tabular-nums">
                      {q.priority}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-medium leading-relaxed text-slate-900">
                        {q.question}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={q.targets_status} size="xs" />
                          <span className="text-[10.5px] font-medium text-slate-500">
                            {DECISION_DISPLAY_NAMES[q.decision] ?? q.decision}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => copySingle(q)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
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

        {questions.length > 0 && (
          <button
            type="button"
            onClick={copyAll}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#091324] px-4 py-2.5 text-xs font-medium text-white shadow-[0_1px_2px_rgba(9,19,36,0.2)] transition hover:bg-[#162a4f] cursor-pointer"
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

        <div className="flex items-start gap-2 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2.5 text-[11px] leading-snug text-slate-500">
          <SendHorizontal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            Review before sending — BriefReady never messages clients
            automatically.
          </span>
        </div>
      </div>
    </div>
  );
}
