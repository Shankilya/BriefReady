"use client";

import { RotateCcw, ShieldCheck, Sparkles, WifiOff } from "lucide-react";
import type { HealthResponse, ProcessingMode } from "@/types";

interface HeaderProps {
  health: HealthResponse | null;
  activeMode: ProcessingMode | null;
  usedFallback: boolean;
  hasResult: boolean;
  onReset: () => void;
}

export function Header({
  health,
  activeMode,
  usedFallback,
  hasResult,
  onReset,
}: HeaderProps) {
  const effectiveMode: ProcessingMode | null = activeMode ?? health?.mode ?? null;
  const isAiActive = effectiveMode === "ai_verified" && !usedFallback;
  const isRulesOnly = effectiveMode === "rules_only" || usedFallback;

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#091324]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={hasResult ? onReset : undefined}
            className={`group flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#091324] shadow-[0_1px_2px_rgba(0,0,0,0.2)] ring-1 ring-white/20 transition ${
              hasResult ? "cursor-pointer hover:scale-[1.03]" : "cursor-default"
            }`}
            aria-label="BriefReady home"
          >
            <ShieldCheck className="h-[19px] w-[19px] stroke-[2.2]" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[15px] font-semibold tracking-tight text-white sm:text-base">
                BriefReady
              </h1>
              <span className="hidden rounded-full border border-white/15 bg-white/8 px-2 py-0.5 text-[10px] font-medium tracking-wide text-slate-200 sm:inline-flex items-center">
                Evidence Gate
              </span>
            </div>
            <p className="truncate text-[11.5px] text-slate-400">
              Turn vague client requests into verified, editable project briefs.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAiActive && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/12 px-2.5 py-1 text-[11px] font-medium text-emerald-200"
              title="Gemini extraction is active and independently verified by the Evidence Gate"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-soft" />
              <Sparkles className="h-3 w-3 text-emerald-300" />
              <span>AI Verified</span>
            </span>
          )}

          {isRulesOnly && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/12 px-2.5 py-1 text-[11px] font-medium text-amber-200"
              title="Running deterministic Evidence Gate extraction without an external AI call"
            >
              <WifiOff className="h-3 w-3 text-amber-300" />
              <span>Rules-only mode</span>
            </span>
          )}

          {!effectiveMode && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-pulse-soft" />
              <span>Connecting…</span>
            </span>
          )}

          {hasResult && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/18 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>New request</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
