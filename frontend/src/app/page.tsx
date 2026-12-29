"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FileCheck2,
  HelpCircle,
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

type MiddleTab = "brief" | "decisions" | "checklist" | "audit";

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [requestText, setRequestText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [briefFields, setBriefFields] = useState<BriefField[]>([]);
  const [originalBriefFields, setOriginalBriefFields] = useState<BriefField[]>(
    []
  );
  const [activeTab, setActiveTab] = useState<MiddleTab>("brief");
  const [showInputEditor, setShowInputEditor] = useState(false);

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
      setShowInputEditor(false);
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
    setShowInputEditor(false);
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

  const isEmptyHero = !analysis && !isLoading;

  const totalDecisions = analysis?.decisions.length || 9;
  const confirmedPct = analysis
    ? Math.round((analysis.summary_counts.confirmed_decisions / totalDecisions) * 100)
    : 0;
  const unclearPct = analysis
    ? Math.round((analysis.summary_counts.unclear_decisions / totalDecisions) * 100)
    : 0;
  const missingPct = analysis ? Math.max(0, 100 - confirmedPct - unclearPct) : 0;

  const priorityFive = analysis?.decisions.filter((d) => d.is_priority_five) ?? [];
  const additionalDecisions =
    analysis?.decisions.filter((d) => !d.is_priority_five) ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB]">
      <Header
        health={health}
        activeMode={analysis?.processing_mode ?? null}
        usedFallback={analysis?.ai_status.used_fallback ?? false}
        hasResult={Boolean(analysis)}
        onReset={handleReset}
      />

      <main
        className={`mx-auto w-full max-w-[1640px] flex-1 px-4 sm:px-6 lg:px-8 ${
          isEmptyHero ? "py-10 lg:py-14 hero-grid-bg" : "py-5 lg:py-6"
        }`}
      >
        {/* Error alert */}
        {error && (
          <div className="mb-5 animate-fade-in">
            <ErrorMessage message={error} onRetry={handleAnalyze} />
          </div>
        )}

        {/* EMPTY STATE: Spacious Editorial Hero Command Center */}
        {isEmptyHero && (
          <div className="mx-auto max-w-6xl space-y-10 animate-fade-in">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              {/* Left: Value proposition & Proof Preview */}
              <div className="space-y-6 lg:col-span-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-700 shadow-2xs">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>AI suggests. Evidence confirms.</span>
                </div>

                <div className="space-y-3">
                  <h2 className="text-3xl font-bold tracking-tight text-[#091324] sm:text-4xl lg:leading-[1.12]">
                    Never treat an assumption as a client requirement
                  </h2>
                  <p className="text-[14.5px] leading-relaxed text-slate-600">
                    Paste any vague WhatsApp message or email. BriefReady
                    verifies every quote, exposes ambiguity, flags missing
                    decisions, and drafts up to five sharp client questions.
                  </p>
                </div>

                {/* Live Evidence Preview Card */}
                <div className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_8px_30px_-16px_rgba(9,19,36,0.12)]">
                  <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    <span>How the Evidence Gate classifies</span>
                    <span className="text-[#091324]">3 Strict States</span>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/55 px-3 py-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-emerald-950">
                        Confirmed — Verified verbatim
                      </p>
                      <p className="mt-0.5 text-[11px] text-emerald-800">
                        &ldquo;Home, Menu and Contact pages&rdquo; matches source text with no ambiguity.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/55 px-3 py-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-amber-950">
                        Unclear — Vague or conditional
                      </p>
                      <p className="mt-0.5 text-[11px] text-amber-800">
                        &ldquo;before Diwali if possible&rdquo; is a wish, not a fixed launch date.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl border border-purple-200/80 bg-purple-50/55 px-3 py-2.5">
                    <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-purple-950">
                        Missing — Marked &ldquo;To be confirmed&rdquo;
                      </p>
                      <p className="mt-0.5 text-[11px] text-purple-800">
                        No budget, hosting, or approval owner mentioned yet.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Prominent Request Composer */}
              <div className="lg:col-span-7">
                <RequestInput
                  value={requestText}
                  onChange={setRequestText}
                  onAnalyze={handleAnalyze}
                  isLoading={isLoading}
                  aiConfigured={health?.ai_configured ?? false}
                  variant="hero"
                />
              </div>
            </div>

            {/* Subtle 3-step pipeline strip */}
            <div className="grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-7 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Paste raw request",
                  desc: "WhatsApp chat, email, or rough client note — preserved verbatim.",
                },
                {
                  step: "02",
                  title: "Independent Evidence Gate",
                  desc: "Quotes, numbers, dates & vague wording checked before classifying.",
                },
                {
                  step: "03",
                  title: "Brief, checklist & 5 questions",
                  desc: "Editable spec with user-edit tags and copy-ready client questions.",
                },
              ].map((item, idx) => (
                <div
                  key={item.step}
                  className="flex items-start gap-3 rounded-xl border border-slate-200/70 bg-white/80 p-3.5"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#091324]/6 text-[11px] font-bold text-[#091324] tabular-nums">
                    {item.step}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-semibold text-slate-900">
                        {item.title}
                      </p>
                      {idx < 2 && (
                        <ArrowRight className="hidden h-3 w-3 text-slate-300 sm:inline-block" />
                      )}
                    </div>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LOADING STATE */}
        {isLoading && (
          <div className="mx-auto max-w-3xl py-10 animate-fade-in">
            <LoadingState />
          </div>
        )}

        {/* ACTIVE 3-PANEL WORKSPACE */}
        {!isLoading && analysis && (
          <div className="space-y-5 animate-fade-in">
            {/* Rules-only fallback notice */}
            {analysis.ai_status.used_fallback && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <span className="font-semibold">Rules-only mode active:</span>{" "}
                  {analysis.ai_status.fallback_reason ??
                    "External AI is unavailable — running deterministic Evidence Gate analysis locally."}{" "}
                  Nothing is fabricated; review every &ldquo;To be confirmed&rdquo; item with your client.
                </div>
              </div>
            )}

            {/* Readiness Progress Strip */}
            <div className="rounded-2xl border border-slate-200/90 bg-white px-5 py-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Brief Readiness
                    </span>
                    <span className="text-base font-bold text-[#091324] tabular-nums">
                      {confirmedPct}%
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                    <span className="inline-flex items-center gap-1.5 text-emerald-800">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <strong className="tabular-nums">
                        {analysis.summary_counts.confirmed_points}
                      </strong>{" "}
                      Confirmed
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-amber-800">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      <strong className="tabular-nums">
                        {analysis.summary_counts.unclear_points}
                      </strong>{" "}
                      Unclear
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-purple-800">
                      <span className="h-2 w-2 rounded-full bg-purple-500" />
                      <strong className="tabular-nums">
                        {analysis.summary_counts.missing_decisions}
                      </strong>{" "}
                      Missing decisions
                    </span>
                    {analysis.summary_counts.rejected_points > 0 && (
                      <span className="inline-flex items-center gap-1.5 text-rose-700">
                        <span className="h-2 w-2 rounded-full bg-rose-500" />
                        <strong className="tabular-nums">
                          {analysis.summary_counts.rejected_points}
                        </strong>{" "}
                        Rejected
                      </span>
                    )}
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>
                    {analysis.processing_mode === "ai_verified"
                      ? `Gemini (${analysis.ai_status.model}) · Evidence verified`
                      : "Local Rules-Only · Evidence verified"}
                  </span>
                </span>
              </div>

              {/* Proportional 9-decision progress bar */}
              <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                {confirmedPct > 0 && (
                  <div
                    className="h-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${confirmedPct}%` }}
                    title={`${analysis.summary_counts.confirmed_decisions}/9 decisions confirmed`}
                  />
                )}
                {unclearPct > 0 && (
                  <div
                    className="h-full bg-amber-400 transition-all duration-500"
                    style={{ width: `${unclearPct}%` }}
                    title={`${analysis.summary_counts.unclear_decisions}/9 decisions unclear`}
                  />
                )}
                {missingPct > 0 && (
                  <div
                    className="h-full bg-purple-400 transition-all duration-500"
                    style={{ width: `${missingPct}%` }}
                    title={`${analysis.summary_counts.missing_decisions}/9 decisions missing`}
                  />
                )}
              </div>
            </div>

            {/* 3-Panel Single-Screen Workspace */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
              {/* LEFT PANEL: Highlighted Request + Collapsible Input Editor */}
              <section
                aria-label="Original Request"
                className="space-y-3.5 lg:col-span-4 xl:col-span-3 lg:sticky lg:top-[76px]"
              >
                <OriginalRequest
                  originalText={analysis.original_request}
                  highlights={analysis.highlights}
                  missingDecisions={analysis.missing_decisions}
                  promptInjectionWarning={analysis.prompt_injection_warning}
                  promptInjectionNote={analysis.prompt_injection_note}
                />

                <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                  <button
                    type="button"
                    onClick={() => setShowInputEditor((v) => !v)}
                    className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                    aria-expanded={showInputEditor}
                  >
                    <span>Edit or analyse another request</span>
                    {showInputEditor ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                  {showInputEditor && (
                    <div className="border-t border-slate-100 p-2">
                      <RequestInput
                        value={requestText}
                        onChange={setRequestText}
                        onAnalyze={handleAnalyze}
                        isLoading={isLoading}
                        privacyNotice={analysis.privacy_notice}
                        aiConfigured={health?.ai_configured ?? false}
                        variant="compact"
                      />
                    </div>
                  )}
                </div>
              </section>

              {/* MIDDLE PANEL: Elevated Document Canvas */}
              <section
                aria-label="Generated Brief"
                className="lg:col-span-5 xl:col-span-6"
              >
                <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
                  {/* Underline Navigation Tabs */}
                  <nav
                    className="flex overflow-x-auto border-b border-slate-200/80 bg-slate-50/60 px-3 pt-2 gap-1"
                    aria-label="Brief views"
                  >
                    {[
                      {
                        id: "brief" as MiddleTab,
                        label: "Brief",
                        Icon: FileCheck2,
                      },
                      {
                        id: "decisions" as MiddleTab,
                        label: "9 Decisions",
                        Icon: Layers,
                      },
                      {
                        id: "checklist" as MiddleTab,
                        label: `Checklist (${analysis.deliverables_checklist.length})`,
                        Icon: ClipboardCheck,
                      },
                      {
                        id: "audit" as MiddleTab,
                        label: `Audit (${analysis.verification_results.length})`,
                        Icon: ShieldCheck,
                      },
                    ].map(({ id, label, Icon }) => {
                      const active = activeTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setActiveTab(id)}
                          className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-medium transition cursor-pointer ${
                            active
                              ? "border-[#091324] text-[#091324] bg-white rounded-t-lg font-semibold"
                              : "border-transparent text-slate-500 hover:text-slate-900 hover:bg-white/60 rounded-t-lg"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </nav>

                  <div className="p-5 sm:p-6 bg-[#FCFDFF]">
                    {activeTab === "brief" && (
                      <BriefEditor
                        fields={briefFields}
                        onUpdateField={handleUpdateField}
                        onRevertField={handleRevertField}
                      />
                    )}

                    {activeTab === "decisions" && (
                      <div className="space-y-5">
                        <div>
                          <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">
                            Nine Core Decisions
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Priority decisions (P1–P5) are grouped first. Content
                            is evaluated separately for Text and Images.
                          </p>
                        </div>

                        <div className="space-y-2.5">
                          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                            First Five Priority Decisions
                          </p>
                          <div className="grid grid-cols-1 gap-2.5">
                            {priorityFive.map((d) => (
                              <DecisionCard key={d.decision} decision={d} />
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2.5 pt-1">
                          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                            Additional Decisions
                          </p>
                          <div className="grid grid-cols-1 gap-2.5">
                            {additionalDecisions.map((d) => (
                              <DecisionCard key={d.decision} decision={d} />
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === "checklist" && (
                      <DeliverablesChecklist
                        items={analysis.deliverables_checklist}
                      />
                    )}

                    {activeTab === "audit" && (
                      <EvidenceAudit results={analysis.verification_results} />
                    )}
                  </div>
                </div>
              </section>

              {/* RIGHT PANEL: Sticky Client Questions Composer */}
              <section
                aria-label="Client Questions"
                className="lg:col-span-3 lg:sticky lg:top-[76px]"
              >
                <ClientQuestions questions={analysis.client_questions} />
              </section>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-3.5 text-center text-[11px] text-slate-500">
        BriefReady · AI suggests, evidence confirms · Processed in memory and never stored.
      </footer>
    </div>
  );
}
