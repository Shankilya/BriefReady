"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ChevronsDownUp,
  Info,
  RotateCcw,
} from "lucide-react";
import { BriefEditor } from "@/components/BriefEditor";
import { ClientQuestions } from "@/components/ClientQuestions";
import { DecisionCard } from "@/components/DecisionCard";
import { ErrorMessage } from "@/components/ErrorMessage";
import { EvidenceAudit } from "@/components/EvidenceAudit";
import { Header } from "@/components/Header";
import { HowItWorksView } from "@/components/HowItWorksView";
import { LoadingState } from "@/components/LoadingState";
import { OriginalRequest } from "@/components/OriginalRequest";
import { RequestInput } from "@/components/RequestInput";
import { SettingsView } from "@/components/SettingsView";
import { Sidebar, type NavSection } from "@/components/Sidebar";
import { SummaryCards } from "@/components/SummaryCards";
import { Toast } from "@/components/Toast";
import {
  ApiError,
  analyzeRequestText,
  checkBackendHealth,
} from "@/services/api";
import type { AnalyzeResponse, BriefField, HealthResponse } from "@/types";

export default function HomePage() {
  const [activeNav, setActiveNav] = useState<NavSection>("workspace");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthChecked, setHealthChecked] = useState(false);

  const [requestText, setRequestText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [briefFields, setBriefFields] = useState<BriefField[]>([]);
  const [originalBriefFields, setOriginalBriefFields] = useState<BriefField[]>(
    []
  );

  // Expandable decision cards state (Priority decisions default open!)
  const [expandedDecisions, setExpandedDecisions] = useState<Set<string>>(
    new Set()
  );
  const [showAllDecisions, setShowAllDecisions] = useState(true);

  // Toast notification state
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 2600);
  }, []);

  const refreshHealth = useCallback(async () => {
    setHealthChecked(false);
    const info = await checkBackendHealth();
    setHealth(info);
    setHealthChecked(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    checkBackendHealth().then((info) => {
      if (!cancelled) {
        setHealth(info);
        setHealthChecked(true);
      }
    });
    return () => {
      cancelled = true;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleAnalyze = async () => {
    if (!requestText.trim()) return;
    setActiveNav("workspace");
    setIsLoading(true);
    setError(null);

    try {
      const result = await analyzeRequestText(requestText);
      setAnalysis(result);
      setBriefFields(result.brief.fields);
      setOriginalBriefFields(result.brief.fields);
      // Default expand all 5 priority decisions + any unclear/confirmed decisions for instant scannability
      const initialExpanded = new Set(
        result.decisions
          .filter((d) => d.is_priority_five || d.status !== "missing")
          .map((d) => d.decision)
      );
      setExpandedDecisions(initialExpanded);
      setShowAllDecisions(true);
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

  const handleSelectNav = useCallback((nav: NavSection) => {
    setActiveNav(nav);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const handleNewAnalysis = () => {
    handleSelectNav("workspace");
    setRequestText("");
    setAnalysis(null);
    setBriefFields([]);
    setOriginalBriefFields([]);
    setError(null);
    setExpandedDecisions(new Set());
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

  const toggleDecision = (key: string) => {
    setExpandedDecisions((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleAllDecisions = () => {
    if (!analysis) return;
    const allKeys = analysis.decisions.map((d) => d.decision);
    const allOpen = allKeys.every((k) => expandedDecisions.has(k));
    setExpandedDecisions(allOpen ? new Set() : new Set(allKeys));
  };

  const allExpanded =
    Boolean(analysis) &&
    analysis!.decisions.every((d) => expandedDecisions.has(d.decision));

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        onNewAnalysis={handleNewAnalysis}
        health={health}
        healthChecked={healthChecked}
        onRefreshHealth={refreshHealth}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main content area offset by fixed desktop sidebar */}
      <div className="flex min-h-screen flex-col lg:pl-[248px]">
        <Header
          activeNav={activeNav}
          hasResult={Boolean(analysis)}
          health={health}
          activeMode={analysis?.processing_mode ?? null}
          usedFallback={analysis?.ai_status.used_fallback ?? false}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          {activeNav === "how-it-works" && <HowItWorksView />}

          {activeNav === "settings" && (
            <SettingsView
              health={health}
              healthChecked={healthChecked}
              onRefreshHealth={refreshHealth}
            />
          )}

          {activeNav === "workspace" && (
            <div className="space-y-6">
              {error && (
                <div className="animate-fade-in">
                  <ErrorMessage message={error} onRetry={handleAnalyze} />
                </div>
              )}

              {/* INITIAL EMPTY / INPUT STATE */}
              {!isLoading && !analysis && (
                <div className="py-1 sm:py-3">
                  <RequestInput
                    value={requestText}
                    onChange={setRequestText}
                    onAnalyze={handleAnalyze}
                    isLoading={isLoading}
                    aiConfigured={health?.ai_configured ?? false}
                  />
                </div>
              )}

              {/* LOADING SKELETON + ANIMATED PROGRESS */}
              {isLoading && <LoadingState />}

              {/* RESULTS WORKSPACE */}
              {!isLoading && analysis && (
                <div className="space-y-6 animate-fade-in">
                  {/* Top action / fallback strip */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold tracking-tight text-[#111827]">
                        Analysis Results
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        {analysis.processing_mode === "ai_verified"
                          ? `Extracted by ${analysis.ai_status.model} and verified by the independent Evidence Gate.`
                          : "Processed locally in Rules-Only mode and verified by the Evidence Gate."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleNewAnalysis}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#111827] shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-[#64748B]" />
                      <span>Analyse another request</span>
                    </button>
                  </div>

                  {analysis.ai_status.used_fallback && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/[0.08] px-4 py-3 text-xs text-[#92400E]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                      <div>
                        <span className="font-semibold">
                          Rules-only mode active:
                        </span>{" "}
                        {analysis.ai_status.fallback_reason ??
                          "External AI is unavailable — running deterministic verification locally."}{" "}
                        Nothing is fabricated.
                      </div>
                    </div>
                  )}

                  {/* 3 TOP SUMMARY CARDS: CONFIRMED / UNCLEAR / MISSING */}
                  <SummaryCards counts={analysis.summary_counts} />

                  {/* MAIN RESULTS GRID: Left (Highlights + 9 Decisions + Brief Spec + Audit) | Right (Client Questions) */}
                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
                    <div className="space-y-6 xl:col-span-8">
                      {/* Verbatim highlighted original request */}
                      <OriginalRequest
                        originalText={analysis.original_request}
                        highlights={analysis.highlights}
                        missingDecisions={analysis.missing_decisions}
                        promptInjectionWarning={analysis.prompt_injection_warning}
                        promptInjectionNote={analysis.prompt_injection_note}
                      />

                      {/* GENERATED BRIEF EDITOR (Specification Document + Deliverables) */}
                      <BriefEditor
                        fields={briefFields}
                        deliverables={analysis.deliverables_checklist}
                        onUpdateField={handleUpdateField}
                        onRevertField={handleRevertField}
                        onCopied={showToast}
                      />

                      {/* NINE PROJECT DECISIONS (Expandable/Collapsible Grid) */}
                      <section aria-label="Nine project decisions" className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-[#111827]">
                              Nine Project Decisions
                            </h3>
                            <p className="text-xs text-[#64748B]">
                              Expand any decision card to inspect extracted
                              facts, supporting quotes, and gaps.
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={toggleAllDecisions}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#64748B] transition hover:border-slate-300 hover:text-[#111827] cursor-pointer"
                            >
                              <ChevronsDownUp className="h-3.5 w-3.5" />
                              <span>
                                {allExpanded ? "Collapse all" : "Expand all"}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowAllDecisions((v) => !v)}
                              aria-expanded={showAllDecisions}
                              aria-label={
                                showAllDecisions
                                  ? "Collapse nine project decisions section"
                                  : "Expand nine project decisions section"
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-[#64748B] transition hover:border-slate-300 hover:text-[#111827] cursor-pointer"
                            >
                              {showAllDecisions ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {showAllDecisions && (
                          <div className="grid grid-cols-1 gap-2.5 items-start">
                            {analysis.decisions.map((decision) => (
                              <DecisionCard
                                key={decision.decision}
                                decision={decision}
                                expanded={expandedDecisions.has(
                                  decision.decision
                                )}
                                onToggle={() =>
                                  toggleDecision(decision.decision)
                                }
                              />
                            ))}
                          </div>
                        )}
                      </section>

                      {/* Transparent Evidence Gate Audit */}
                      <EvidenceAudit results={analysis.verification_results} />
                    </div>

                    {/* RIGHT DISTINCT PANEL: CLIENT QUESTIONS */}
                    <aside
                      aria-label="Client Questions"
                      className="xl:col-span-4 xl:sticky xl:top-[84px]"
                    >
                      <ClientQuestions
                        questions={analysis.client_questions}
                        onCopied={showToast}
                      />
                    </aside>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        <footer className="border-t border-slate-200/80 bg-white px-6 py-3 text-center text-[11px] text-[#64748B]">
          BriefReady · AI suggests, evidence confirms · Stateless in-memory
          processing
        </footer>
      </div>

      <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </div>
  );
}
