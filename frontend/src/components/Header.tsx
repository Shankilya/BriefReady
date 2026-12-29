"use client";

import {
  ChevronRight,
  Lock,
  Menu,
  Sparkles,
  WifiOff,
} from "lucide-react";
import type { HealthResponse, ProcessingMode } from "@/types";
import type { NavSection } from "./Sidebar";

interface HeaderProps {
  activeNav: NavSection;
  hasResult: boolean;
  health: HealthResponse | null;
  activeMode: ProcessingMode | null;
  usedFallback: boolean;
  onOpenMobileMenu: () => void;
}

const TITLE_MAP: Record<NavSection, string> = {
  workspace: "Project Analysis",
  "how-it-works": "How It Works",
  settings: "Settings",
};

export function Header({
  activeNav,
  hasResult,
  health,
  activeMode,
  usedFallback,
  onOpenMobileMenu,
}: HeaderProps) {
  const effectiveMode: ProcessingMode | null = activeMode ?? health?.mode ?? null;
  const isAiActive = effectiveMode === "ai_verified" && !usedFallback;
  const isRulesOnly = effectiveMode === "rules_only" || usedFallback;

  const pageTitle = TITLE_MAP[activeNav];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-50 hover:text-[#111827] lg:hidden cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            {/* Breadcrumb navigation */}
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1 text-[11px] font-medium text-[#64748B]"
            >
              <span>BriefReady</span>
              <ChevronRight className="h-3 w-3 text-slate-400" />
              <span>Workspace</span>
              <ChevronRight className="h-3 w-3 text-slate-400" />
              <span className="truncate text-[#111827]">
                {activeNav === "workspace" && hasResult
                  ? "Analysis Results"
                  : pageTitle}
              </span>
            </nav>

            <h1 className="truncate text-lg font-semibold tracking-tight text-[#111827]">
              {pageTitle}
            </h1>
          </div>
        </div>

        {/* Right status indicators */}
        <div className="flex items-center gap-2">
          <span
            className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-[#F7F8FA] px-2.5 py-1 text-[11px] font-medium text-[#64748B]"
            title="Submitted requests are processed in memory and are never stored or logged."
          >
            <Lock className="h-3 w-3 text-slate-500" />
            <span>In-memory only</span>
          </span>

          {isAiActive && (
            <span
              className="inline-flex items-center gap-1.5 rounded-md border border-[#10B981]/25 bg-[#10B981]/10 px-2.5 py-1 text-[11px] font-medium text-[#047857]"
              title="Gemini extraction is active and verified independently by the Evidence Gate"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
              <span>AI Verified</span>
            </span>
          )}

          {isRulesOnly && (
            <span
              className="inline-flex items-center gap-1.5 rounded-md border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-2.5 py-1 text-[11px] font-medium text-[#B45309]"
              title="Running deterministic Evidence Gate extraction without external AI"
            >
              <WifiOff className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>Rules-only mode</span>
            </span>
          )}

          {!effectiveMode && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-[#64748B]">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-pulse-dot" />
              <span>Checking status…</span>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
