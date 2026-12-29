"use client";

import { useState } from "react";
import {
  ClipboardPaste,
  CornerDownLeft,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";

export const SAMPLE_BAKERY_REQUEST =
  "Hi! We need a modern website for our bakery in Vashi. Home, Menu and Contact pages. Customers should be able to order on WhatsApp. We will send the photos. Need it ASAP, before Diwali if possible. Please keep it simple.";

const MAX_DISPLAY_CHARS = 8000;

interface RequestInputProps {
  value: string;
  onChange: (value: string) => void;
  onAnalyze: () => void;
  isLoading: boolean;
  privacyNotice?: string;
  aiConfigured: boolean;
}

export function RequestInput({
  value,
  onChange,
  onAnalyze,
  isLoading,
  privacyNotice,
  aiConfigured,
}: RequestInputProps) {
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const handlePaste = async () => {
    setPasteNotice(null);
    if (!navigator.clipboard?.readText) {
      setPasteNotice(
        "Clipboard access is unavailable here — press Ctrl+V inside the text box."
      );
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        onChange(text.slice(0, MAX_DISPLAY_CHARS));
      } else {
        setPasteNotice("Clipboard is empty.");
      }
    } catch {
      setPasteNotice(
        "Clipboard permission denied — press Ctrl+V inside the text box."
      );
    }
  };

  const trimmedLen = value.trim().length;
  const isOverLimit = value.length > MAX_DISPLAY_CHARS;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      (e.metaKey || e.ctrlKey) &&
      e.key === "Enter" &&
      trimmedLen > 0 &&
      !isOverLimit &&
      !isLoading
    ) {
      e.preventDefault();
      onAnalyze();
    }
  };

  return (
    <div className="mx-auto max-w-3xl animate-fade-in">
      {/* Heading & supporting copy */}
      <div className="mb-5">
        <p className="mb-2 inline-flex items-center gap-1.5 rounded-md border border-[#6366F1]/20 bg-[#6366F1]/[0.07] px-2.5 py-1 text-[11px] font-medium text-[#4F46E5]">
          <Sparkles className="h-3 w-3" />
          <span>Evidence-Verified Project Scoping</span>
        </p>
        <h2 className="text-2xl font-semibold tracking-tight text-[#111827] sm:text-[32px] sm:leading-tight">
          Let&apos;s clarify your next project.
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#64748B]">
          Paste a raw WhatsApp message, email, or client note. BriefReady
          separates verified requirements from assumptions, flags missing
          decisions, and drafts a specification brief plus up to five client
          questions.
        </p>
      </div>

      {/* Prominent Request Input Card */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(17,24,39,0.04),0_8px_24px_-12px_rgba(17,24,39,0.08)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
          <span className="text-xs font-semibold text-[#111827]">
            Client project request
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChange(SAMPLE_BAKERY_REQUEST)}
              className="rounded-md border border-slate-200 bg-[#F7F8FA] px-2.5 py-1 text-[11px] font-medium text-[#111827] transition hover:border-slate-300 hover:bg-slate-100 cursor-pointer"
            >
              Load example
            </button>
            <button
              type="button"
              onClick={handlePaste}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#64748B] transition hover:border-slate-300 hover:text-[#111827] cursor-pointer"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span>Paste request</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <label htmlFor="client-request-input" className="sr-only">
            Client project request
          </label>
          <textarea
            id="client-request-input"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              if (pasteNotice) setPasteNotice(null);
            }}
            onKeyDown={handleKeyDown}
            rows={6}
            placeholder={
              'e.g. "Hi! We need a modern website for our bakery in Vashi. Home, Menu and Contact pages. Customers should be able to order on WhatsApp. We will send the photos. Need it ASAP, before Diwali if possible. Please keep it simple."'
            }
            className="w-full resize-y rounded-lg border border-slate-200 bg-[#F7F8FA] p-3.5 text-sm leading-relaxed text-[#111827] placeholder:text-slate-400 transition focus:border-[#6366F1] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#6366F1]/12"
            disabled={isLoading}
          />

          {pasteNotice && (
            <p className="mt-2 text-xs text-amber-700">{pasteNotice}</p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <span
                className={`tabular-nums ${
                  isOverLimit ? "font-semibold text-rose-600" : ""
                }`}
              >
                {value.length.toLocaleString()} /{" "}
                {MAX_DISPLAY_CHARS.toLocaleString()} chars
              </span>
              <span className="hidden sm:inline text-slate-300">·</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-500">
                <CornerDownLeft className="h-3 w-3" />
                <span>Ctrl+Enter to analyse</span>
              </span>
            </div>

            <button
              type="button"
              onClick={onAnalyze}
              disabled={isLoading || trimmedLen === 0 || isOverLimit}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/40 focus:ring-offset-1 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analysing…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Analyse Request</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200/80 bg-[#F7F8FA] px-3 py-2.5 text-[11.5px] leading-relaxed text-[#64748B]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <p>
              {privacyNotice ??
                (aiConfigured
                  ? "Privacy disclosure: Your pasted text is sent to the configured AI provider strictly for structured extraction. BriefReady runs in memory and never stores, logs, or sends messages to clients."
                  : "Privacy notice: Currently running in local Rules-Only mode. Text is processed in memory and never stored or sent to an external AI.")}
            </p>
          </div>
        </div>
      </div>

      {/* Subtle 3-state legend explaining the core product rule */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            <span className="text-xs font-semibold text-[#111827]">Confirmed</span>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#64748B]">
            Exact quote verified with no ambiguity.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
            <span className="text-xs font-semibold text-[#111827]">Unclear</span>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#64748B]">
            Mentioned, but vague, subjective, or conditional.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#8B5CF6]" />
            <span className="text-xs font-semibold text-[#111827]">Missing</span>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#64748B]">
            Unanswered — marked &ldquo;To be confirmed&rdquo;.
          </p>
        </div>
      </div>
    </div>
  );
}
