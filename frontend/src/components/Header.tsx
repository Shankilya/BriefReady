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
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B1528] text-white shadow-sm">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          {/* BriefReady brand mark */}
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#0B1528] shadow-sm">
            <ShieldCheck className="h-5 w-5 stroke-[2.25]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-white sm:text-lg">
                BriefReady
              </h1>
              <span className="hidden rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300 sm:inline-block">
                Evidence Gate
              </span>
            </div>
            <p className="truncate text-xs text-slate-300">
              Turn vague client requests into verified, editable project briefs.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* AI / Rules-only mode indicators */}
          {isAiActive && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-200"
              title="Gemini extraction is active and verified by the backend Evidence Gate"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              <span>AI Verified</span>
            </span>
          )}

          {isRulesOnly && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-200"
              title="Running deterministic Evidence Gate extraction without an external AI call"
            >
              <WifiOff className="h-3.5 w-3.5 text-amber-300" />
              <span>Rules-only mode</span>
            </span>
          )}

          {!effectiveMode && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-xs text-slate-300">
              <span className="h-2 w-2 rounded-full bg-slate-400" />
              <span>Checking status…</span>
            </span>
          )}

          {hasResult && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700 hover:text-white cursor-pointer"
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
