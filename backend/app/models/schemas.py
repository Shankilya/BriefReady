"""Strict Pydantic models for BriefReady extraction, verification, and API responses."""

from enum import Enum
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class DecisionKey(str, Enum):
    """The nine core decision categories evaluated for every project request."""

    PAGES = "pages"
    FEATURES = "features"
    CONTENT = "content"
    DEADLINE = "deadline"
    DEFINITION_OF_DONE = "definition_of_done"
    PROJECT_GOAL = "project_goal"
    LOOK_AND_FEEL = "look_and_feel"
    HOSTING_AND_HANDOVER = "hosting_and_handover"
    BUDGET = "budget"


class ContentSubPart(str, Enum):
    """Content must be evaluated separately for text and images."""

    TEXT = "text"
    IMAGES = "images"


class ClassificationStatus(str, Enum):
    """Final evidence-backed classification status."""

    CONFIRMED = "confirmed"
    UNCLEAR = "unclear"
    MISSING = "missing"


class PointVerificationStatus(str, Enum):
    """Per-point verification outcome produced exclusively by the Evidence Gate."""

    CONFIRMED = "confirmed"
    UNCLEAR = "unclear"
    REJECTED = "rejected"


class ProcessingMode(str, Enum):
    AI_VERIFIED = "ai_verified"
    RULES_ONLY = "rules_only"


# ---------------------------------------------------------------------------
# AI Extraction Schema (STRICT: AI cannot decide final classification status)
# ---------------------------------------------------------------------------


class AIExtractedPoint(BaseModel):
    """A candidate requirement proposed by the AI (or rules extractor).

    Intentionally excludes any `status` or `classification` field so that
    only the independent Evidence Gate can determine Confirmed / Unclear / Rejected.
    """

    model_config = ConfigDict(extra="ignore")

    decision: DecisionKey = Field(
        description="One of the 9 project decision categories."
    )
    sub_part: Optional[ContentSubPart] = Field(
        default=None,
        description="Required when decision is 'content': either 'text' or 'images'.",
    )
    statement: str = Field(
        min_length=1,
        max_length=300,
        description="Short statement summarizing what the client explicitly said.",
    )
    quote: str = Field(
        min_length=1,
        max_length=500,
        description="Exact verbatim substring copied from the client request.",
    )
    suggested_interpretation: str = Field(
        default="",
        max_length=300,
        description="Optional AI suggestion for clarification; never treated as confirmed.",
    )


class AIExtractionResponse(BaseModel):
    """Structured JSON envelope returned by Gemini."""

    model_config = ConfigDict(extra="ignore")

    extracted_points: list[AIExtractedPoint] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Vague Language & Evidence Gate Models
# ---------------------------------------------------------------------------


class VagueTermFlag(BaseModel):
    """A detected vague, subjective, or conditional expression."""

    term: str
    category: Literal["style", "timeline", "scope", "budget", "commitment"]
    start: int
    end: int
    context_snippet: str
    reason: str
    needs_clarification: bool = True


class VerificationResult(BaseModel):
    """Independent Evidence Gate evaluation for a single extracted point."""

    point_index: int
    decision: DecisionKey
    sub_part: Optional[ContentSubPart] = None
    statement: str
    quote: str
    suggested_interpretation: str = ""
    quote_verified: bool
    quote_start: Optional[int] = None
    quote_end: Optional[int] = None
    matched_quote_text: Optional[str] = None
    numbers_verified: bool
    dates_verified: bool
    assumption_check_passed: bool = True
    prompt_injection_detected: bool = False
    has_vague_or_conditional_language: bool = False
    vague_terms_found: list[str] = Field(default_factory=list)
    unsupported_tokens: list[str] = Field(default_factory=list)
    rejection_reason: Optional[str] = None
    status: PointVerificationStatus
    evidence_note: str
    retried: bool = False


# ---------------------------------------------------------------------------
# Gap Detection Models
# ---------------------------------------------------------------------------


class ContentSubPartStatus(BaseModel):
    """Evaluation for one sub-part of Content (text or images)."""

    sub_part: ContentSubPart
    label: str
    status: ClassificationStatus
    confirmed_statements: list[str] = Field(default_factory=list)
    unclear_statements: list[str] = Field(default_factory=list)
    evidence_quotes: list[str] = Field(default_factory=list)
    missing_note: Optional[str] = None


class DecisionEvaluation(BaseModel):
    """Aggregated status for one of the nine core decisions."""

    decision: DecisionKey
    label: str
    priority: int
    is_priority_five: bool
    status: ClassificationStatus
    confirmed_points: list[str] = Field(default_factory=list)
    unclear_points: list[str] = Field(default_factory=list)
    evidence_quotes: list[str] = Field(default_factory=list)
    missing_note: Optional[str] = None
    sub_parts: Optional[list[ContentSubPartStatus]] = None


# ---------------------------------------------------------------------------
# Brief, Checklist, Highlights, and Client Questions Models
# ---------------------------------------------------------------------------


class BriefField(BaseModel):
    """A single section/field inside the generated editable brief."""

    key: str
    label: str
    decision: Optional[DecisionKey] = None
    status: ClassificationStatus
    value: str
    supporting_quotes: list[str] = Field(default_factory=list)
    unclear_notes: list[str] = Field(default_factory=list)
    is_edited: bool = False
    source: Literal["client_confirmed", "to_be_confirmed"]


class StructuredBrief(BaseModel):
    """Structured editable brief generated strictly from verified evidence."""

    project_overview: BriefField
    confirmed_pages: BriefField
    confirmed_features: BriefField
    content_requirements: BriefField
    project_goal: BriefField
    design_direction: BriefField
    deadline: BriefField
    definition_of_completion: BriefField
    hosting_and_handover: BriefField
    budget: BriefField
    fields: list[BriefField]


class DeliverableItem(BaseModel):
    """A single deliverable item backed exclusively by confirmed evidence."""

    id: str
    label: str
    decision: DecisionKey
    quote: str
    source_status: Literal["confirmed"] = "confirmed"


class ClientQuestion(BaseModel):
    """A prioritised clarification question ready to send to the client."""

    id: str
    priority: int
    decision: DecisionKey
    question: str
    reason: str
    targets_status: Literal["missing", "unclear"]


class HighlightSpan(BaseModel):
    """Character-accurate highlight range within original_request."""

    start: int
    end: int
    text: str
    status: Literal["confirmed", "unclear"]
    decision: DecisionKey
    label: str
    reason: str


class AIStatusInfo(BaseModel):
    """Operational metadata about AI extraction vs rules-only fallback."""

    available: bool
    provider: str = "google_gemini"
    model: str
    used_fallback: bool
    fallback_reason: Optional[str] = None
    retry_count: int = 0


class SummaryCounts(BaseModel):
    """Counts across verified points and the nine decision categories."""

    confirmed_points: int
    unclear_points: int
    rejected_points: int
    confirmed_decisions: int
    unclear_decisions: int
    missing_decisions: int


# ---------------------------------------------------------------------------
# Public API Request / Response Models
# ---------------------------------------------------------------------------


class AnalyzeRequest(BaseModel):
    """Incoming client request payload."""

    text: str = Field(
        ...,
        min_length=1,
        description="Raw unstructured client project request text.",
    )


class AnalyzeResponse(BaseModel):
    """Full structured analysis output returned by POST /api/analyze."""

    original_request: str
    processing_mode: ProcessingMode
    ai_status: AIStatusInfo
    privacy_notice: str
    prompt_injection_warning: bool = False
    prompt_injection_note: Optional[str] = None
    extracted_points: list[AIExtractedPoint]
    verification_results: list[VerificationResult]
    confirmed_points: list[VerificationResult]
    unclear_points: list[VerificationResult]
    missing_decisions: list[DecisionKey]
    decisions: list[DecisionEvaluation]
    vague_term_flags: list[VagueTermFlag]
    highlights: list[HighlightSpan]
    brief: StructuredBrief
    deliverables_checklist: list[DeliverableItem]
    client_questions: list[ClientQuestion]
    summary_counts: SummaryCounts


class HealthResponse(BaseModel):
    """Response returned by GET/POST /api/health."""

    status: Literal["ok"] = "ok"
    ai_configured: bool
    mode: ProcessingMode
    model: str
    version: str
