import type {
  AIExtractedPoint,
  AnalyzeResponse,
  ProcessingMode,
  VerificationResult,
} from "@/types";
import { extractWithAI } from "./aiExtractor";
import {
  buildBrief,
  buildDeliverablesChecklist,
  buildHighlights,
} from "./briefBuilder";
import type { ServerConfig } from "./config";
import { verifyAllPoints } from "./evidenceGate";
import { findGaps } from "./gapFinder";
import { generateQuestions } from "./questionGenerator";
import { extractWithRules } from "./rulesExtractor";
import { detectPromptInjections } from "./textNormalizer";
import { detectVagueTerms } from "./vagueTerms";

const getPrivacyNoticeAI = (provider: string) =>
  provider === "nvidia_nim"
    ? "Privacy notice: Your pasted text is sent to NVIDIA NIM AI strictly for structured extraction. BriefReady processes requests in memory and does not store or log client messages. Nothing is ever sent to a client automatically."
    : "Privacy notice: Your pasted text is sent to Google Gemini for structured extraction only. BriefReady processes requests in memory and does not store or log client messages. Nothing is ever sent to a client automatically.";

const PRIVACY_NOTICE_RULES =
  "Privacy notice: Running in local Rules-Only mode — your text is NOT sent to any external AI provider. BriefReady processes requests in memory and does not store or log client messages.";

export interface PipelineDependencies {
  aiExtractor?: typeof extractWithAI;
}

export async function runAnalysis(
  originalRequest: string,
  config: ServerConfig,
  deps?: PipelineDependencies
): Promise<AnalyzeResponse> {
  const callAI = deps?.aiExtractor ?? extractWithAI;

  const injectionHits = detectPromptInjections(originalRequest);
  const promptInjectionWarning = injectionHits.length > 0;
  const promptInjectionNote = promptInjectionWarning
    ? `Detected ${injectionHits.length} instruction-like phrase(s) inside the pasted text. Treated strictly as untrusted data and excluded from confirmed requirements.`
    : null;

  const vagueFlags = detectVagueTerms(originalRequest);

  let retryCount = 0;
  const aiOutcome = await callAI(originalRequest, config);

  let extractedPoints: AIExtractedPoint[];
  let verificationResults: VerificationResult[];
  let processingMode: ProcessingMode;
  let privacyNotice: string;

  if (!aiOutcome.usedFallback) {
    extractedPoints = aiOutcome.points;
    verificationResults = verifyAllPoints(originalRequest, extractedPoints, false);

    // Retry extraction ONCE if Evidence Gate rejected any candidate point
    const rejected = verificationResults.filter((r) => r.status === "rejected");
    if (rejected.length > 0) {
      retryCount = 1;
      const retryOutcome = await callAI(originalRequest, config, rejected);
      if (!retryOutcome.usedFallback) {
        extractedPoints = retryOutcome.points;
        verificationResults = verifyAllPoints(originalRequest, extractedPoints, true);
      }
    }

    processingMode = "ai_verified";
    privacyNotice = getPrivacyNoticeAI(aiOutcome.provider);
  } else {
    extractedPoints = extractWithRules(originalRequest);
    verificationResults = verifyAllPoints(originalRequest, extractedPoints, false);
    processingMode = "rules_only";
    privacyNotice = PRIVACY_NOTICE_RULES;
  }

  const confirmedPoints = verificationResults.filter((r) => r.status === "confirmed");
  const unclearPoints = verificationResults.filter((r) => r.status === "unclear");
  const rejectedPoints = verificationResults.filter((r) => r.status === "rejected");

  const { decisions, missingDecisions } = findGaps(verificationResults);
  const brief = buildBrief(decisions, verificationResults);
  const deliverables = buildDeliverablesChecklist(verificationResults);
  const questions = generateQuestions(originalRequest, decisions, vagueFlags);
  const highlights = buildHighlights(originalRequest, verificationResults, vagueFlags);

  return {
    original_request: originalRequest,
    processing_mode: processingMode,
    ai_status: {
      available: aiOutcome.aiAvailable,
      provider: aiOutcome.provider || "nvidia_nim",
      model: aiOutcome.model,
      used_fallback: aiOutcome.usedFallback,
      fallback_reason: aiOutcome.fallbackReason,
      retry_count: retryCount,
    },
    privacy_notice: privacyNotice,
    prompt_injection_warning: promptInjectionWarning,
    prompt_injection_note: promptInjectionNote,
    extracted_points: extractedPoints,
    verification_results: verificationResults,
    confirmed_points: confirmedPoints,
    unclear_points: unclearPoints,
    missing_decisions: missingDecisions,
    decisions,
    vague_term_flags: vagueFlags,
    highlights,
    brief,
    deliverables_checklist: deliverables,
    client_questions: questions,
    summary_counts: {
      confirmed_points: confirmedPoints.length,
      unclear_points: unclearPoints.length,
      rejected_points: rejectedPoints.length,
      confirmed_decisions: decisions.filter((d) => d.status === "confirmed").length,
      unclear_decisions: decisions.filter((d) => d.status === "unclear").length,
      missing_decisions: decisions.filter((d) => d.status === "missing").length,
    },
  };
}
