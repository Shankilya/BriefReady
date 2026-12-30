"use client";

import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  HelpCircle,
  Lock,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Paste raw request",
    desc: "Drop in an unstructured WhatsApp message, email, or chat note. BriefReady preserves every character verbatim without altering the client's wording.",
    Icon: FileText,
  },
  {
    num: "02",
    title: "Structured extraction",
    desc: "NVIDIA NIM AI (or Google Gemini when configured) extracts candidate points with exact quotes, and the local Rules-Only engine runs automatically whenever AI is unavailable.",
    Icon: Sparkles,
  },
  {
    num: "03",
    title: "Independent Evidence Gate",
    desc: "Our TypeScript verification engine checks every quote verbatim, verifies numbers and dates, blocks ungrounded assumptions, ignores prompt injections, and flags vague terms.",
    Icon: ShieldCheck,
  },
  {
    num: "04",
    title: "Brief, checklist & 5 questions",
    desc: "Unresolved fields stay 'To be confirmed'. Deliverables include only confirmed items, and up to 5 copy-ready questions settle the highest-risk gaps.",
    Icon: MessageSquareText,
  },
];

const DECISIONS = [
  "Pages (P1)",
  "Features (P2)",
  "Content — Text & Images (P3)",
  "Deadline (P4)",
  "Definition of Done (P5)",
  "Project Goal (P6)",
  "Look and Feel (P7)",
  "Hosting and Handover (P8)",
  "Budget (P9)",
];

export function HowItWorksView() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.03)]">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6366F1]">
          Core Principle
        </p>
        <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-[#111827]">
          AI suggests. Evidence determines what is confirmed.
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
          BriefReady sits between receiving a vague project request and starting
          development. AI extraction can never classify a requirement as{" "}
          <strong className="text-[#111827]">Confirmed</strong> on its own —
          only the independent backend Evidence Gate can promote a claim after
          verifying exact supporting text.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {STEPS.map(({ num, title, desc, Icon }) => (
          <div
            key={num}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(17,24,39,0.03)]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6366F1]/10 text-[#6366F1]">
                <Icon className="h-[18px] w-[18px]" />
              </div>
              <span className="text-xs font-semibold text-slate-400 tabular-nums">
                {num}
              </span>
            </div>
            <h3 className="mt-3 text-sm font-semibold text-[#111827]">
              {title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
              {desc}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#10B981]/25 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#047857]">
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
            <span>Confirmed</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
            Verbatim quote verified in the original request, numbers/dates
            matched, and no unresolved ambiguity.
          </p>
        </div>

        <div className="rounded-xl border border-[#F59E0B]/30 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#B45309]">
            <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
            <span>Unclear</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
            Mentioned in the request, but contains vague, subjective, or
            conditional language (e.g., &ldquo;modern&rdquo;, &ldquo;ASAP&rdquo;,
            &ldquo;if possible&rdquo;).
          </p>
        </div>

        <div className="rounded-xl border border-[#8B5CF6]/25 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6D28D9]">
            <HelpCircle className="h-4 w-4 text-[#8B5CF6]" />
            <span>Missing</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
            Not answered in the request. Displayed as{" "}
            <em>To be confirmed</em> inside the editable specification brief.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(17,24,39,0.03)]">
        <h3 className="text-sm font-semibold text-[#111827]">
          Nine Decisions Evaluated on Every Request
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {DECISIONS.map((d) => (
            <span
              key={d}
              className="rounded-md border border-slate-200 bg-[#F7F8FA] px-2.5 py-1 text-xs font-medium text-[#111827]"
            >
              {d}
            </span>
          ))}
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200/80 bg-[#F7F8FA] px-3.5 py-2.5 text-xs text-[#64748B]">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            Privacy by design: No accounts, no database, and no message logging.
            Everything is processed strictly in memory.
          </span>
        </div>
      </div>
    </div>
  );
}
