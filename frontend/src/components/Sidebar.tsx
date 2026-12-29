"use client";

import {
  BookOpen,
  FileSearch,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import type { HealthResponse } from "@/types";

export type NavSection = "workspace" | "how-it-works" | "settings";

interface SidebarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  onNewAnalysis: () => void;
  health: HealthResponse | null;
  healthChecked: boolean;
  onRefreshHealth: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  Icon: typeof FileSearch;
}> = [
  { id: "workspace", label: "Current Workspace", Icon: FileSearch },
  { id: "how-it-works", label: "How It Works", Icon: BookOpen },
  { id: "settings", label: "Settings", Icon: Settings },
];

export function Sidebar({
  activeNav,
  onSelectNav,
  onNewAnalysis,
  health,
  healthChecked,
  onRefreshHealth,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const connectionState = !healthChecked
    ? "checking"
    : health
      ? health.ai_configured
        ? "ai"
        : "rules"
      : "offline";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#111827] text-slate-300">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6366F1] text-white shadow-xs">
            <ShieldCheck className="h-[18px] w-[18px] stroke-[2.2]" />
          </div>
          <div className="min-w-0">
            <span className="block truncate text-[15px] font-semibold tracking-tight text-white">
              BriefReady
            </span>
            <span className="block text-[10.5px] text-slate-400">
              Evidence Gate
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary New Analysis CTA */}
      <div className="px-3 pt-4 pb-2">
        <button
          type="button"
          onClick={() => {
            onNewAnalysis();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-3 py-2 text-[13px] font-medium text-white transition hover:bg-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/50 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Analysis</span>
        </button>
      </div>

      {/* Navigation links */}
      <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-3">
        <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Navigation
        </p>
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeNav === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectNav(id);
                onCloseMobile();
              }}
              aria-current={active ? "page" : undefined}
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition cursor-pointer ${
                active
                  ? "bg-white/10 text-white"
                  : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-[#818CF8]" : "text-slate-400"
                }`}
              />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom backend connection status */}
      <div className="border-t border-white/[0.08] p-3">
        <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-medium uppercase tracking-wider text-slate-500">
              Backend API
            </span>
            <button
              type="button"
              onClick={onRefreshHealth}
              aria-label="Refresh backend connection status"
              title="Refresh backend connection"
              className="rounded p-1 text-slate-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-1.5 flex items-center gap-2">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                connectionState === "ai"
                  ? "bg-[#10B981] animate-pulse-dot"
                  : connectionState === "rules"
                    ? "bg-[#F59E0B]"
                    : connectionState === "offline"
                      ? "bg-rose-500"
                      : "bg-slate-500 animate-pulse-dot"
              }`}
            />
            <span className="truncate text-xs font-medium text-slate-200">
              {connectionState === "ai"
                ? "Connected · AI Ready"
                : connectionState === "rules"
                  ? "Connected · Rules-Only"
                  : connectionState === "offline"
                    ? "Offline / Unreachable"
                    : "Checking status…"}
            </span>
          </div>

          {health && (
            <p className="mt-1 truncate text-[10.5px] text-slate-500">
              {health.ai_configured ? health.model : "Local rules engine"} · v{health.version}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed vertical sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:block lg:w-[248px]">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#111827]/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
