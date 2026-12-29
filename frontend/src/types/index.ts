export type DecisionKey =
  | "pages"
  | "features"
  | "content"
  | "deadline"
  | "definition_of_done"
  | "project_goal"
  | "look_and_feel"
  | "hosting_and_handover"
  | "budget";

export type ContentSubPart = "text" | "images";

export type ClassificationStatus = "confirmed" | "unclear" | "missing";

export type PointVerificationStatus = "confirmed" | "unclear" | "rejected";

export type ProcessingMode = "ai_verified" | "rules_only";

export interface AIExtractedPoint {
  decision: DecisionKey;
  sub_part: ContentSubPart | null;
  statement: string;
  quote: string;
  suggested_interpretation: string;
}

export interface VagueTermFlag {
  term: string;
  category: "style" | "timeline" | "scope" | "budget" | "commitment";
  start: number;
  end: number;
  context_snippet: string;
  reason: string;
  needs_clarification: boolean;
}

export interface VerificationResult {
  point_index: number;
  decision: DecisionKey;
  sub_part: ContentSubPart | null;
  statement: string;
  quote: string;
  suggested_interpretation: string;
  quote_verified: boolean;
  quote_start: number | null;
  quote_end: number | null;
  matched_quote_text: string | null;
  numbers_verified: boolean;
  dates_verified: boolean;
  assumption_check_passed: boolean;
  prompt_injection_detected: boolean;
  has_vague_or_conditional_language: boolean;
  vague_terms_found: string[];
  unsupported_tokens: string[];
  rejection_reason: string | null;
  status: PointVerificationStatus;
  evidence_note: string;
  retried: boolean;
}

export interface ContentSubPartStatus {
  sub_part: ContentSubPart;
  label: string;
  status: ClassificationStatus;
  confirmed_statements: string[];
  unclear_statements: string[];
  evidence_quotes: string[];
  missing_note: string | null;
}

export interface DecisionEvaluation {
  decision: DecisionKey;
  label: string;
  priority: number;
  is_priority_five: boolean;
  status: ClassificationStatus;
  confirmed_points: string[];
  unclear_points: string[];
  evidence_quotes: string[];
  missing_note: string | null;
  sub_parts: ContentSubPartStatus[] | null;
}

export interface BriefField {
  key: string;
  label: string;
  decision: DecisionKey | null;
  status: ClassificationStatus;
  value: string;
  supporting_quotes: string[];
  unclear_notes: string[];
  is_edited: boolean;
  source: "client_confirmed" | "to_be_confirmed";
}

export interface StructuredBrief {
  project_overview: BriefField;
  confirmed_pages: BriefField;
  confirmed_features: BriefField;
  content_requirements: BriefField;
  project_goal: BriefField;
  design_direction: BriefField;
  deadline: BriefField;
  definition_of_completion: BriefField;
  hosting_and_handover: BriefField;
  budget: BriefField;
  fields: BriefField[];
}

export interface DeliverableItem {
  id: string;
  label: string;
  decision: DecisionKey;
  quote: string;
  source_status: "confirmed";
}

export interface ClientQuestion {
  id: string;
  priority: number;
  decision: DecisionKey;
  question: string;
  reason: string;
  targets_status: "missing" | "unclear";
}

export interface HighlightSpan {
  start: number;
  end: number;
  text: string;
  status: "confirmed" | "unclear";
  decision: DecisionKey;
  label: string;
  reason: string;
}

export interface AIStatusInfo {
  available: boolean;
  provider: string;
  model: string;
  used_fallback: boolean;
  fallback_reason: string | null;
  retry_count: number;
}

export interface SummaryCounts {
  confirmed_points: number;
  unclear_points: number;
  rejected_points: number;
  confirmed_decisions: number;
  unclear_decisions: number;
  missing_decisions: number;
}

export interface AnalyzeResponse {
  original_request: string;
  processing_mode: ProcessingMode;
  ai_status: AIStatusInfo;
  privacy_notice: string;
  prompt_injection_warning: boolean;
  prompt_injection_note: string | null;
  extracted_points: AIExtractedPoint[];
  verification_results: VerificationResult[];
  confirmed_points: VerificationResult[];
  unclear_points: VerificationResult[];
  missing_decisions: DecisionKey[];
  decisions: DecisionEvaluation[];
  vague_term_flags: VagueTermFlag[];
  highlights: HighlightSpan[];
  brief: StructuredBrief;
  deliverables_checklist: DeliverableItem[];
  client_questions: ClientQuestion[];
  summary_counts: SummaryCounts;
}

export interface HealthResponse {
  status: "ok";
  ai_configured: boolean;
  mode: ProcessingMode;
  model: string;
  version: string;
}
