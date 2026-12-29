"use client";

import { useState } from "react";
import { ClipboardPaste, FileText, Loader2, ShieldAlert, Sparkles } from "lucide-react";

const SAMPLE_BAKERY_REQUEST =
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
      setPasteNotice("Clipboard access is unavailable here — press Ctrl+V inside the text box.");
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
      setPasteNotice("Clipboard permission denied — press Ctrl+V inside the text box.");
    }
  };

  const trimmedLen = value.trim().length;
  const isOverLimit = value.length > MAX_DISPLAY_CHARS;

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#0B1528]" />
          <h2 className="text-sm font-semibold text-slate-900">Original Request</h2>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange(SAMPLE_BAKERY_REQUEST)}
            className="rounded-md px-2 py-1 text-[11px] font-medium text-[#172B4D] transition hover:bg-slate-100 cursor-pointer"
          >
            Load example
          </button>
          <button
            type="button"
            onClick={handlePaste}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span>Paste request</span>
          </button>
        </div>
      </div>

      <div className="p-4">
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
          rows={9}
          placeholder="Paste the client's WhatsApp message, email, or project note here exactly as received…"
          className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#0B1528] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1528]/10 transition"
          disabled={isLoading}
        />

        {pasteNotice && (
          <p className="mt-1.5 text-[11px] text-amber-700">{pasteNotice}</p>
        )}

        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
          <span>Original wording is preserved verbatim.</span>
          <span className={isOverLimit ? "font-semibold text-rose-600" : ""}>
            {value.length.toLocaleString()} / {MAX_DISPLAY_CHARS.toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          onClick={onAnalyze}
          disabled={isLoading || trimmedLen === 0 || isOverLimit}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B1528] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[#172B4D] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Analysing…</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>Analyse request</span>
            </>
          )}
        </button>

        <div className="mt-3 flex items-start gap-2 rounded-lg border border-slate-200/80 bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-600">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
          <p>
            {privacyNotice ??
              (aiConfigured
                ? "AI disclosure: Pasted text is sent to Google Gemini for structured extraction only. Nothing is stored, logged, or sent to any client."
                : "Privacy notice: Currently running in local Rules-Only mode. Text is processed in memory and never stored or sent to an external AI.")}
          </p>
        </div>
      </div>
    </div>
  );
}
