"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Eye,
  MessageSquareText,
  SendHorizontal,
} from "lucide-react";
import type { ClientQuestion } from "@/types";
import { DECISION_DISPLAY_NAMES } from "@/services/api";
import { StatusBadge } from "./StatusBadge";

interface ClientQuestionsProps {
  questions: ClientQuestion[];
  onCopied?: (msg: string) => void;
}

export function ClientQuestions({ questions, onCopied }: ClientQuestionsProps) {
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
      onCopied?.(`Question ${q.priority} copied to clipboard`);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(formattedMessage);
      setCopiedAll(true);
      onCopied?.(`All ${questions.length} client questions copied to clipboard`);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(17,24,39,0.03)] overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-[#F7F8FA]/80 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#6366F1]/10 text-[#6366F1]">
            <MessageSquareText className="h-3.5 w-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-[13px] font-semibold text-[#111827]">
                Client Questions
              </h2>
              <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-[#111827] tabular-nums">
                {questions.length}/5
              </span>
            </div>
          </div>
        </div>

        {questions.length > 0 && (
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-[#64748B] transition hover:text-[#111827] cursor-pointer"
          >
            <Eye className="h-3 w-3" />
            <span>{showPreview ? "List" : "Preview"}</span>
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        {questions.length === 0 ? (
          <div className="rounded-lg border border-[#10B981]/25 bg-[#10B981]/[0.06] p-4 text-center text-xs leading-relaxed text-[#065F46]">
            All core decisions appear clearly confirmed — no follow-up questions
            needed right now.
          </div>
        ) : showPreview ? (
          <div className="rounded-lg border border-slate-200 bg-[#F7F8FA] p-3.5 text-[12.5px] leading-relaxed text-[#111827] whitespace-pre-wrap">
            {formattedMessage}
          </div>
        ) : (
          <ol className="space-y-2.5">
            {questions.map((q) => {
              const isCopied = copiedId === q.id;
              const isHigh = q.priority <= 2;
              return (
                <li
                  key={q.id}
                  className="rounded-lg border border-slate-200 bg-[#F7F8FA]/50 p-3.5 transition hover:border-slate-300 hover:bg-white"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#111827] text-[11px] font-semibold text-white tabular-nums">
                      {q.priority}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            isHigh
                              ? "bg-[#6366F1]/12 text-[#4F46E5]"
                              : "bg-slate-200/70 text-[#64748B]"
                          }`}
                        >
                          {isHigh ? "High priority" : "Medium priority"}
                        </span>
                        <StatusBadge status={q.targets_status} size="xs" />
                      </div>

                      <p className="text-[12.5px] font-medium leading-relaxed text-[#111827]">
                        {q.question}
                      </p>

                      <p className="mt-1.5 text-[11px] leading-snug text-[#64748B]">
                        {q.reason}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                        <span className="text-[10.5px] font-medium text-[#64748B]">
                          {DECISION_DISPLAY_NAMES[q.decision] ?? q.decision}
                        </span>
                        <button
                          type="button"
                          onClick={() => copySingle(q)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-[#111827] transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3 w-3 text-[#10B981]" />
                              <span className="text-[#047857]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3 text-[#64748B]" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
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
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#4F46E5] cursor-pointer"
          >
            {copiedAll ? (
              <>
                <Check className="h-3.5 w-3.5 text-white" />
                <span>Copied All</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy All</span>
              </>
            )}
          </button>
        )}

        <div className="flex items-start gap-2 rounded-lg border border-slate-200/80 bg-[#F7F8FA] px-3 py-2 text-[11px] leading-snug text-[#64748B]">
          <SendHorizontal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            Ready to paste into WhatsApp or email. BriefReady never sends
            messages automatically.
          </span>
        </div>
      </div>
    </div>
  );
}
