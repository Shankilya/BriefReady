"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  Info,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { BriefEditor } from "@/components/BriefEditor";
import { ClientQuestions } from "@/components/ClientQuestions";
import { DecisionCard } from "@/components/DecisionCard";
import { DeliverablesChecklist } from "@/components/DeliverablesChecklist";
import { ErrorMessage } from "@/components/ErrorMessage";
import { EvidenceAudit } from "@/components/EvidenceAudit";
import { Header } from "@/components/Header";
import { LoadingState } from "@/components/LoadingState";
import { OriginalRequest } from "@/components/OriginalRequest";
import { RequestInput } from "@/components/RequestInput";
import {
  ApiError,
  analyzeRequestText,
  checkBackendHealth,
} from "@/services/api";
import type { AnalyzeResponse, BriefField, HealthResponse } from "@/types";

type MiddleTab = "brief" | "decisions" | "checklist";

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [requestText, setRequestText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [briefFields, setBriefFields] = useState<BriefField[]>([]);
  const [originalBriefFields, setOriginalBriefFields] = useState<BriefField[]>([]);
  const [activeTab, setActiveTab] = useState<MiddleTab>("brief");

  useEffect(() => {
    let cancelled = false;
    checkBackendHealth().then((info) => {
      if (!cancelled) setHealth(info);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAnalyze = async () => {
    if (!requestText.trim()) return;
    setIsLoading(true);
    setError(null);

    try {
      const result = await analyzeRequestText(requestText);
      setAnalysis(result);
      setBriefFields(result.brief.fields);
      setOriginalBriefFields(result.brief.fields);
      setActiveTab("brief");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred while analysing the request.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setRequestText("");
    setAnalysis(null);
    setBriefFields([]);
    setOriginalBriefFields([]);
    setError(null);
    setActiveTab("brief");
  };

  const handleUpdateField = (key: string, newValue: string) => {
    setBriefFields((prev) =>
      prev.map((f) => {
        if (f.key !== key) return f;
        const original = originalBriefFields.find((o) => o.key === key);
        const changed = original ? newValue !== original.value : true;
        return {
          ...f,
          value: newValue,
          is_edited: changed,
        };
      })
    );
  };

  const handleRevertField = (key: string) => {
    const original = originalBriefFields.find((o) => o.key === key);
    if (!original) return;
    setBriefFields((prev) =>
      prev.map((f) => (f.key === key ? { ...original, is_edited: false } : f))
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9]">
      <Header
        health={health}
        activeMode={analysis?.processing_mode ?? null}
        usedFallback={analysis?.ai_status.used_fallback ?? false}
        hasResult={Boolean(analysis)}
        onReset={handleReset}
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-5 sm:px-6">
        {/* Core principle banner when rules-only fallback triggers during analysis */}
        {analysis?.ai_status.used_fallback && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 animate-fade-in">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <span className="font-semibold">Rules-only mode active:</span>{" "}
              {analysis.ai_status.fallback_reason ??
                "External AI is unavailable — running deterministic Evidence Gate analysis locally."}{" "}
              Nothing is fabricated; review every &ldquo;To be confirmed&rdquo; item with your client.
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 animate-fade-in">
            <ErrorMessage message={error} onRetry={handleAnalyze} />
          </div>
        )}

        {/* Responsive 3-panel single-screen workspace */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* LEFT PANEL: Original Request + Highlights */}
          <section
            aria-label="Original Request"
            className="space-y-4 lg:col-span-4 xl:col-span-3"
          >
            <RequestInput
              value={requestText}
              onChange={setRequestText}
              onAnalyze={handleAnalyze}
              isLoading={isLoading}
              privacyNotice={analysis?.privacy_notice}
              aiConfigured={health?.ai_configured ?? false}
            />

            {analysis && !isLoading && (
              <OriginalRequest
                originalText={analysis.original_request}
                highlights={analysis.highlights}
                missingDecisions={analysis.missing_decisions}
                promptInjectionWarning={analysis.prompt_injection_warning}
                promptInjectionNote={analysis.prompt_injection_note}
              />
            )}
          </section>

          {/* MIDDLE PANEL: Generated Brief, 9 Decisions, Deliverables Checklist */}
          <section
            aria-label="Generated Brief"
            className="space-y-4 lg:col-span-5 xl:col-span-6"
          >
            {isLoading && <LoadingState />}

            {!isLoading && !analysis && (
              <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B1528] text-white shadow-sm">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h2 className="text-base font-semibold text-slate-900">
                  Never treat an assumption as a client requirement
                </h2>
                <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-600">
                  Paste any unstructured WhatsApp message or email on the left.
                  BriefReady extracts candidate details, independently verifies
                  every quote, flags vague language, detects missing decisions,
                  and drafts up to five sharp client questions.
                </p>

                <div className="mx-auto mt-6 grid max-w-xl grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
                    <p className="text-xs font-semibold text-emerald-900">
                      Confirmed
                    </p>
                    <p className="mt-1 text-[11px] text-emerald-800">
                      Verbatim quote verified with no unresolved ambiguity.
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3">
                    <p className="text-xs font-semibold text-amber-900">
                      Unclear
                    </p>
                    <p className="mt-1 text-[11px] text-amber-800">
                      Mentioned, but vague, subjective, or conditional.
                    </p>
                  </div>
                  <div className="rounded-lg border border-purple-200 bg-purple-50/70 p-3">
                    <p className="text-xs font-semibold text-purple-900">
                      Missing
                    </p>
                    <p className="mt-1 text-[11px] text-purple-800">
                      Not answered yet — marked &ldquo;To be confirmed&rdquo;.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {!isLoading && analysis && (
              <div className="space-y-4 animate-fade-in">
                {/* Summary KPI Strip */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 shadow-2xs">
                    <p className="text-[11px] font-medium text-emerald-800">
                      Confirmed pts
                    </p>
                    <p className="mt-0.5 text-xl font-bold text-emerald-900">
                      {analysis.summary_counts.confirmed_points}
                    </p>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 shadow-2xs">
                    <p className="text-[11px] font-medium text-amber-800">
                      Unclear pts
                    </p>
                    <p className="mt-0.5 text-xl font-bold text-amber-900">
                      {analysis.summary_counts.unclear_points}
                    </p>
                  </div>
                  <div className="rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 shadow-2xs">
                    <p className="text-[11px] font-medium text-purple-800">
                      Missing decisions
                    </p>
                    <p className="mt-0.5 text-xl font-bold text-purple-900">
                      {analysis.summary_counts.missing_decisions}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs">
                    <p className="text-[11px] font-medium text-slate-600">
                      Rejected claims
                    </p>
                    <p className="mt-0.5 text-xl font-bold text-slate-900">
                      {analysis.summary_counts.rejected_points}
                    </p>
                  </div>
                </div>

                {/* Middle Panel Tabs */}
                <div className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs">
                  <nav
                    className="grid grid-cols-3 gap-1"
                    aria-label="Brief views"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveTab("brief")}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition cursor-pointer ${
                        activeTab === "brief"
                          ? "bg-[#0B1528] text-white shadow-2xs"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      <span>Brief</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("decisions")}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition cursor-pointer ${
                        activeTab === "decisions"
                          ? "bg-[#0B1528] text-white shadow-2xs"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>9 Decisions</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("checklist")}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition cursor-pointer ${
                        activeTab === "checklist"
                          ? "bg-[#0B1528] text-white shadow-2xs"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      <span>
                        Checklist ({analysis.deliverables_checklist.length})
                      </span>
                    </button>
                  </nav>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 shadow-xs">
                  {activeTab === "brief" && (
                    <BriefEditor
                      fields={briefFields}
                      onUpdateField={handleUpdateField}
                      onRevertField={handleRevertField}
                    />
                  )}

                  {activeTab === "decisions" && (
                    <div className="space-y-2.5">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          Nine Core Decisions
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          First five priority decisions (P1–P5) appear at the top. Content is evaluated separately for Text and Images.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 gap-2.5">
                        {analysis.decisions.map((d) => (
                          <DecisionCard key={d.decision} decision={d} />
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === "checklist" && (
                    <DeliverablesChecklist
                      items={analysis.deliverables_checklist}
                    />
                  )}
                </div>

                {/* Expandable Evidence Gate transparency audit */}
                <EvidenceAudit results={analysis.verification_results} />
              </div>
            )}
          </section>

          {/* RIGHT PANEL: Up to 5 Prioritised Client Questions */}
          <section
            aria-label="Client Questions"
            className="space-y-4 lg:col-span-3"
          >
            {analysis && !isLoading ? (
              <div className="animate-fade-in">
                <ClientQuestions questions={analysis.client_questions} />
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <CheckCircle2 className="h-4 w-4 text-[#0B1528]" />
                  <h2>Client Questions</h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  After analysis, up to five copy-ready clarification questions
                  will appear here — ranked to settle the biggest risks before
                  development starts.
                </p>
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-3 text-center text-[11px] text-slate-500">
        BriefReady · AI suggests, evidence confirms. Requests are processed in memory and never stored.
      </footer>
    </div>
  );
}
