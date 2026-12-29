"use client";

import { Keyboard, Lock, RefreshCw, Server, Sparkles } from "lucide-react";
import { getApiBaseUrl } from "@/services/api";
import type { HealthResponse } from "@/types";

interface SettingsViewProps {
  health: HealthResponse | null;
  healthChecked: boolean;
  onRefreshHealth: () => void;
}

export function SettingsView({
  health,
  healthChecked,
  onRefreshHealth,
}: SettingsViewProps) {
  const apiUrl = getApiBaseUrl();

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-fade-in">
      {/* Connection status card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(17,24,39,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6366F1]/10 text-[#6366F1]">
              <Server className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">
                Backend API Connection
              </h2>
              <p className="text-xs text-[#64748B]">
                Live status from the TypeScript Evidence Gate API routes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefreshHealth}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#64748B]" />
            <span>Check connection</span>
          </button>
        </div>

        <dl className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200/80 bg-[#F7F8FA] text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <dt className="text-[#64748B]">API Endpoint</dt>
            <dd className="font-mono text-[11.5px] font-medium text-[#111827] break-all">
              {apiUrl}
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <dt className="text-[#64748B]">Status</dt>
            <dd className="font-medium text-[#111827]">
              {!healthChecked
                ? "Checking…"
                : health
                  ? "Online (HTTP 200)"
                  : "Unreachable"}
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <dt className="text-[#64748B]">Extraction Mode</dt>
            <dd className="font-medium text-[#111827]">
              {health?.ai_configured
                ? `AI Verified (${health.model})`
                : health
                  ? "Rules-Only Fallback Mode"
                  : "Unknown"}
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <dt className="text-[#64748B]">API Version</dt>
            <dd className="font-mono text-[11.5px] text-[#111827]">
              {health?.version ?? "—"}
            </dd>
          </div>
        </dl>
      </div>

      {/* Privacy card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(17,24,39,0.03)]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#10B981]/10 text-[#10B981]">
            <Lock className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">
              Privacy & Security
            </h2>
            <p className="text-xs text-[#64748B]">
              Built for stateless, confidential client requests.
            </p>
          </div>
        </div>
        <ul className="mt-3.5 space-y-2 text-xs text-[#64748B]">
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" />
            <span>
              Zero database persistence — submitted project requests are
              processed in memory and discarded after the response.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" />
            <span>
              AI API keys stay strictly server-side and are never sent to the
              browser.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" />
            <span>
              Pasted text is treated as untrusted data — embedded prompt
              instructions are detected and excluded.
            </span>
          </li>
        </ul>
      </div>

      {/* Shortcuts & AI fallback note */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
            <Keyboard className="h-4 w-4 text-[#64748B]" />
            <span>Keyboard Shortcut</span>
          </div>
          <p className="mt-2 text-xs text-[#64748B]">
            Press{" "}
            <kbd className="rounded border border-slate-200 bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#111827]">
              Ctrl
            </kbd>{" "}
            +{" "}
            <kbd className="rounded border border-slate-200 bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#111827]">
              Enter
            </kbd>{" "}
            inside the request box to run analysis immediately.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
            <Sparkles className="h-4 w-4 text-[#6366F1]" />
            <span>Automatic Fallback</span>
          </div>
          <p className="mt-2 text-xs text-[#64748B]">
            If the AI provider is unreachable, times out, or hits quota limits,
            BriefReady automatically switches to Rules-Only mode.
          </p>
        </div>
      </div>
    </div>
  );
}
