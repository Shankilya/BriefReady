"""End-to-end BriefReady analysis pipeline.

Coordinates:
1. Prompt-injection detection & vague-language scanning
2. Gemini AI extraction (with strict schema) OR automatic Rules-Only fallback
3. Independent Evidence Gate verification
4. Single retry if AI extraction fails verification on any point
5. Nine-decision Gap Detection (Content split into Text & Images)
6. Structured Brief + Deliverables Checklist + Highlights + Max 5 Questions
"""

from __future__ import annotations

from app.config import Settings
from app.models.schemas import (
    AIExtractedPoint,
    AIStatusInfo,
    AnalyzeResponse,
    ClassificationStatus,
    PointVerificationStatus,
    ProcessingMode,
    SummaryCounts,
)
from app.services.ai_extractor import extract_with_gemini
from app.services.brief_builder import (
    build_brief,
    build_deliverables_checklist,
    build_highlights,
)
from app.services.evidence_gate import verify_all_points
from app.services.gap_finder import find_gaps
from app.services.question_generator import generate_questions
from app.services.rules_extractor import extract_with_rules
from app.utils.text_normalizer import detect_prompt_injections
from app.utils.vague_terms import detect_vague_terms

PRIVACY_NOTICE_AI = (
    "Privacy notice: Your pasted text is sent to Google Gemini for structured extraction only. "
    "BriefReady processes requests in memory and does not store or log client messages. "
    "Nothing is ever sent to a client automatically."
)

PRIVACY_NOTICE_RULES = (
    "Privacy notice: Running in local Rules-Only mode — your text is NOT sent to any external AI provider. "
    "BriefReady processes requests in memory and does not store or log client messages."
)


async def run_analysis(original_request: str, settings: Settings) -> AnalyzeResponse:
    """Execute the full BriefReady verification pipeline without mutating `original_request`."""
    # Detect embedded prompt injections (do not mutate original text!)
    injection_hits = detect_prompt_injections(original_request)
    has_injection = len(injection_hits) > 0
    injection_note = (
        f"Detected {len(injection_hits)} instruction-like phrase(s) inside the pasted text. "
        "Treated strictly as untrusted data and excluded from confirmed requirements."
        if has_injection
        else None
    )

    # Scan vague / subjective / conditional language across full original text
    vague_flags = detect_vague_terms(original_request)

    retry_count = 0
    used_fallback = False
    fallback_reason: str | None = None
    ai_available = False
    model_name = settings.gemini_model

    # Step 2: AI extraction (with Rules-Only fallback)
    ai_outcome = await extract_with_gemini(original_request, settings)
    ai_available = ai_outcome.ai_available
    used_fallback = ai_outcome.used_fallback
    fallback_reason = ai_outcome.fallback_reason
    model_name = ai_outcome.model

    if not used_fallback:
        extracted_points: list[AIExtractedPoint] = ai_outcome.points
        verification_results = verify_all_points(original_request, extracted_points, retried=False)

        # Step 3 retry rule: if verification rejects any point, retry extraction ONCE.
        rejected = [r for r in verification_results if r.status == PointVerificationStatus.REJECTED]
        if rejected:
            retry_count = 1
            retry_outcome = await extract_with_gemini(
                original_request,
                settings,
                retry_feedback=rejected,
            )
            if not retry_outcome.used_fallback:
                extracted_points = retry_outcome.points
                verification_results = verify_all_points(
                    original_request, extracted_points, retried=True
                )
            else:
                # Keep already-verified results from attempt 1 (discarding only rejected points)
                # rather than losing valid verified extractions!
                pass

        processing_mode = ProcessingMode.AI_VERIFIED
        privacy_notice = PRIVACY_NOTICE_AI
    else:
        extracted_points = extract_with_rules(original_request)
        verification_results = verify_all_points(original_request, extracted_points, retried=False)
        processing_mode = ProcessingMode.RULES_ONLY
        privacy_notice = PRIVACY_NOTICE_RULES

    # Partition verified points (rejected points stay only in verification_results for transparency!)
    confirmed_points = [
        r for r in verification_results if r.status == PointVerificationStatus.CONFIRMED
    ]
    unclear_points = [
        r for r in verification_results if r.status == PointVerificationStatus.UNCLEAR
    ]
    rejected_points = [
        r for r in verification_results if r.status == PointVerificationStatus.REJECTED
    ]

    # Step 4: Gap detection across all 9 decisions (with Content split into Text + Images)
    decisions, missing_decisions = find_gaps(verification_results)

    # Step 5: Structured brief
    brief = build_brief(decisions, verification_results)

    # Step 6: Deliverables checklist (strictly confirmed items)
    checklist = build_deliverables_checklist(verification_results)

    # Step 7: Client questions (max 5, prioritised)
    questions = generate_questions(original_request, decisions, vague_flags)

    # Left-panel highlights mapped strictly to character offsets in original_request
    highlights = build_highlights(original_request, verification_results, vague_flags)

    confirmed_dec_count = sum(1 for d in decisions if d.status == ClassificationStatus.CONFIRMED)
    unclear_dec_count = sum(1 for d in decisions if d.status == ClassificationStatus.UNCLEAR)
    missing_dec_count = sum(1 for d in decisions if d.status == ClassificationStatus.MISSING)

    return AnalyzeResponse(
        original_request=original_request,
        processing_mode=processing_mode,
        ai_status=AIStatusInfo(
            available=ai_available,
            provider="google_gemini",
            model=model_name,
            used_fallback=used_fallback,
            fallback_reason=fallback_reason,
            retry_count=retry_count,
        ),
        privacy_notice=privacy_notice,
        prompt_injection_warning=has_injection,
        prompt_injection_note=injection_note,
        extracted_points=extracted_points,
        verification_results=verification_results,
        confirmed_points=confirmed_points,
        unclear_points=unclear_points,
        missing_decisions=missing_decisions,
        decisions=decisions,
        vague_term_flags=vague_flags,
        highlights=highlights,
        brief=brief,
        deliverables_checklist=checklist,
        client_questions=questions,
        summary_counts=SummaryCounts(
            confirmed_points=len(confirmed_points),
            unclear_points=len(unclear_points),
            rejected_points=len(rejected_points),
            confirmed_decisions=confirmed_dec_count,
            unclear_decisions=unclear_dec_count,
            missing_decisions=missing_dec_count,
        ),
    )
