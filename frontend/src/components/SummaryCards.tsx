"use client";

import { AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";
import type { SummaryCounts } from "@/types";

interface SummaryCardsProps {
  counts: SummaryCounts;
}

export function SummaryCards({ counts }: SummaryCardsProps) {
  const cards = [
    {
      key: "confirmed",
      label: "CONFIRMED",
      count: counts.confirmed_points,
      description: "Verified requirements backed by verbatim client quotes.",
      accentText: "text-[#047857]",
      iconBg: "bg-[#10B981]/10 text-[#10B981]",
      topBorder: "border-t-[#10B981]",
      Icon: CheckCircle2,
    },
    {
      key: "unclear",
      label: "UNCLEAR",
      count: counts.unclear_points,
      description: "Mentioned items needing clarification before development.",
      accentText: "text-[#B45309]",
      iconBg: "bg-[#F59E0B]/10 text-[#F59E0B]",
      topBorder: "border-t-[#F59E0B]",
      Icon: AlertTriangle,
    },
    {
      key: "missing",
      label: "MISSING",
      count: counts.missing_decisions,
      description: "Unanswered decisions marked To be confirmed in the brief.",
      accentText: "text-[#6D28D9]",
      iconBg: "bg-[#8B5CF6]/10 text-[#8B5CF6]",
      topBorder: "border-t-[#8B5CF6]",
      Icon: HelpCircle,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {cards.map(({ key, label, count, description, accentText, iconBg, topBorder, Icon }) => (
        <div
          key={key}
          className={`rounded-xl border border-slate-200 border-t-[3px] ${topBorder} bg-white p-4 shadow-[0_1px_2px_rgba(17,24,39,0.03)] transition hover:shadow-[0_4px_12px_-4px_rgba(17,24,39,0.08)]`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className={`text-[11px] font-semibold tracking-wider ${accentText}`}>
                {label}
              </p>
              <p className="mt-1.5 text-3xl font-semibold tracking-tight text-[#111827] tabular-nums">
                {count}
              </p>
            </div>
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
            >
              <Icon className="h-[18px] w-[18px]" />
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
            {description}
          </p>
        </div>
      ))}
    </div>
  );
}
