"""Structured project brief, deliverables checklist, and highlight builder.

Core invariants:
1. Only Evidence-Gate CONFIRMED points may appear as established requirements.
2. Every unresolved (missing or unclear) field displays "To be confirmed".
3. Deliverables checklist contains ONLY items explicitly backed by confirmed quotes.
4. Highlight spans never invent ranges — every span maps to exact characters in `original_request`.
"""

from __future__ import annotations

from app.models.schemas import (
    BriefField,
    ClassificationStatus,
    ContentSubPart,
    DecisionEvaluation,
    DecisionKey,
    DeliverableItem,
    HighlightSpan,
    PointVerificationStatus,
    StructuredBrief,
    VagueTermFlag,
    VerificationResult,
)
from app.services.gap_finder import DECISION_LABELS

TO_BE_CONFIRMED = "To be confirmed"


def _join_points(items: list[str]) -> str:
    cleaned = [i.strip().rstrip(".") for i in items if i.strip()]
    if not cleaned:
        return TO_BE_CONFIRMED
    return "; ".join(cleaned)


def _field_from_decision(
    key: str,
    label: str,
    evaluation: DecisionEvaluation,
    *,
    allow_partial_confirmed: bool = False,
) -> BriefField:
    """Build a BriefField from a DecisionEvaluation without disguising assumptions as confirmed."""
    confirmed = evaluation.confirmed_points
    unclear = evaluation.unclear_points

    if evaluation.status == ClassificationStatus.CONFIRMED and confirmed:
        return BriefField(
            key=key,
            label=label,
            decision=evaluation.decision,
            status=ClassificationStatus.CONFIRMED,
            value=_join_points(confirmed),
            supporting_quotes=evaluation.evidence_quotes,
            unclear_notes=[],
            source="client_confirmed",
        )

    if allow_partial_confirmed and confirmed:
        # E.g. pages or features where specific items are confirmed, even if another item is unclear.
        return BriefField(
            key=key,
            label=label,
            decision=evaluation.decision,
            status=evaluation.status,
            value=_join_points(confirmed),
            supporting_quotes=evaluation.evidence_quotes,
            unclear_notes=unclear,
            source="client_confirmed",
        )

    # For deadline, look_and_feel, budget, definition_of_done, hosting, etc.:
    # unresolved fields MUST display "To be confirmed", with unclear wording shown separately as notes.
    return BriefField(
        key=key,
        label=label,
        decision=evaluation.decision,
        status=evaluation.status,
        value=TO_BE_CONFIRMED,
        supporting_quotes=evaluation.evidence_quotes,
        unclear_notes=unclear,
        source="to_be_confirmed",
    )


def _build_content_field(evaluation: DecisionEvaluation) -> BriefField:
    """Present Content requirements clearly split into Text and Images."""
    if not evaluation.sub_parts:
        return _field_from_decision("content_requirements", "Content Requirements", evaluation)

    parts_summary: list[str] = []
    unclear_notes: list[str] = []
    quotes: list[str] = []

    has_any_confirmed = False
    all_confirmed = True

    for sp in evaluation.sub_parts:
        quotes.extend(sp.evidence_quotes)
        if sp.status == ClassificationStatus.CONFIRMED and sp.confirmed_statements:
            has_any_confirmed = True
            parts_summary.append(f"{sp.label}: {'; '.join(sp.confirmed_statements)}")
        elif sp.status == ClassificationStatus.UNCLEAR:
            all_confirmed = False
            parts_summary.append(f"{sp.label}: {TO_BE_CONFIRMED}")
            if sp.unclear_statements:
                unclear_notes.append(f"{sp.label}: {'; '.join(sp.unclear_statements)}")
            if sp.missing_note:
                unclear_notes.append(sp.missing_note)
        else:
            all_confirmed = False
            parts_summary.append(f"{sp.label}: {TO_BE_CONFIRMED}")
            if sp.missing_note:
                unclear_notes.append(sp.missing_note)

    if all_confirmed and has_any_confirmed:
        status = ClassificationStatus.CONFIRMED
        source = "client_confirmed"
    elif has_any_confirmed:
        status = ClassificationStatus.UNCLEAR
        source = "client_confirmed"
    else:
        status = evaluation.status
        source = "to_be_confirmed"

    # Deduplicate quotes preserving order
    unique_quotes: list[str] = []
    seen_q: set[str] = set()
    for q in quotes:
        if q.lower() not in seen_q:
            seen_q.add(q.lower())
            unique_quotes.append(q)

    value = " | ".join(parts_summary) if has_any_confirmed else TO_BE_CONFIRMED

    return BriefField(
        key="content_requirements",
        label="Content Requirements",
        decision=DecisionKey.CONTENT,
        status=status,
        value=value,
        supporting_quotes=unique_quotes,
        unclear_notes=unclear_notes,
        source=source,  # type: ignore[arg-type]
    )


def build_brief(
    decisions: list[DecisionEvaluation],
    verification_results: list[VerificationResult],
) -> StructuredBrief:
    """Create the editable 10-field StructuredBrief strictly from verified evidence."""
    by_key = {d.decision: d for d in decisions}

    goal_eval = by_key[DecisionKey.PROJECT_GOAL]
    pages_eval = by_key[DecisionKey.PAGES]
    features_eval = by_key[DecisionKey.FEATURES]
    content_eval = by_key[DecisionKey.CONTENT]
    look_eval = by_key[DecisionKey.LOOK_AND_FEEL]
    deadline_eval = by_key[DecisionKey.DEADLINE]
    dod_eval = by_key[DecisionKey.DEFINITION_OF_DONE]
    hosting_eval = by_key[DecisionKey.HOSTING_AND_HANDOVER]
    budget_eval = by_key[DecisionKey.BUDGET]

    # Project Overview summarises ONLY confirmed context (never invents business goals or scope).
    confirmed_goal = goal_eval.confirmed_points
    if confirmed_goal:
        overview_val = _join_points(confirmed_goal)
        overview_status = ClassificationStatus.CONFIRMED
        overview_source = "client_confirmed"
        overview_quotes = goal_eval.evidence_quotes
    else:
        # Check if any confirmed pages/features exist; still keep overview concise & honest.
        conf_points = [
            r.statement.strip().rstrip(".")
            for r in verification_results
            if r.status == PointVerificationStatus.CONFIRMED
            and r.decision in (DecisionKey.PAGES, DecisionKey.FEATURES)
            and r.statement.strip()
        ]
        if conf_points:
            overview_val = f"Confirmed scope mentioned: {'; '.join(conf_points[:4])}. Broader project overview: {TO_BE_CONFIRMED}."
            overview_status = ClassificationStatus.UNCLEAR
            overview_source = "to_be_confirmed"
            overview_quotes = [
                r.matched_quote_text or r.quote
                for r in verification_results
                if r.status == PointVerificationStatus.CONFIRMED
                and r.decision in (DecisionKey.PAGES, DecisionKey.FEATURES)
            ][:4]
        else:
            overview_val = TO_BE_CONFIRMED
            overview_status = ClassificationStatus.MISSING
            overview_source = "to_be_confirmed"
            overview_quotes = []

    project_overview = BriefField(
        key="project_overview",
        label="Project Overview",
        decision=DecisionKey.PROJECT_GOAL,
        status=overview_status,
        value=overview_val,
        supporting_quotes=overview_quotes,
        unclear_notes=goal_eval.unclear_points,
        source=overview_source,  # type: ignore[arg-type]
    )

    confirmed_pages = _field_from_decision(
        "confirmed_pages", "Confirmed Pages", pages_eval, allow_partial_confirmed=True
    )
    confirmed_features = _field_from_decision(
        "confirmed_features", "Confirmed Features", features_eval, allow_partial_confirmed=True
    )
    content_requirements = _build_content_field(content_eval)
    project_goal = _field_from_decision(
        "project_goal", "Project Goal", goal_eval, allow_partial_confirmed=True
    )
    design_direction = _field_from_decision(
        "design_direction", "Design Direction", look_eval
    )
    deadline = _field_from_decision("deadline", "Deadline", deadline_eval)
    definition_of_completion = _field_from_decision(
        "definition_of_completion", "Definition of Completion", dod_eval
    )
    hosting_and_handover = _field_from_decision(
        "hosting_and_handover", "Hosting and Handover", hosting_eval
    )
    budget = _field_from_decision("budget", "Budget", budget_eval)

    fields = [
        project_overview,
        confirmed_pages,
        confirmed_features,
        content_requirements,
        project_goal,
        design_direction,
        deadline,
        definition_of_completion,
        hosting_and_handover,
        budget,
    ]

    return StructuredBrief(
        project_overview=project_overview,
        confirmed_pages=confirmed_pages,
        confirmed_features=confirmed_features,
        content_requirements=content_requirements,
        project_goal=project_goal,
        design_direction=design_direction,
        deadline=deadline,
        definition_of_completion=definition_of_completion,
        hosting_and_handover=hosting_and_handover,
        budget=budget,
        fields=fields,
    )


def build_deliverables_checklist(
    verification_results: list[VerificationResult],
) -> list[DeliverableItem]:
    """Build checklist strictly from CONFIRMED deliverable-bearing points.

    Never invents extra deliverables such as SEO, analytics, QA, or mobile layout
    unless explicitly requested and verified.
    """
    items: list[DeliverableItem] = []
    seen: set[str] = set()

    # Deliverables come strictly from confirmed pages, features, hosting/deployment,
    # and confirmed client-facing content actions (e.g. if developer writes copy).
    deliverable_decisions = {
        DecisionKey.PAGES,
        DecisionKey.FEATURES,
        DecisionKey.HOSTING_AND_HANDOVER,
        DecisionKey.DEFINITION_OF_DONE,
    }

    idx = 1
    for res in verification_results:
        if res.status != PointVerificationStatus.CONFIRMED:
            continue

        include = res.decision in deliverable_decisions

        # Include confirmed content only if it describes something to build/write/source,
        # OR explicitly mark client-provided assets? Better: keep deliverable checklist focused on
        # confirmed build deliverables (and explicitly confirmed text/media work requested from builder).
        if res.decision == DecisionKey.CONTENT:
            low = (res.matched_quote_text or res.quote).lower()
            if any(w in low for w in ("write", "draft", "create", "stock", "source", "shoot", "you will", "agency", "developer")):
                include = True

        # Exclude "we don't have a domain" style negative statements from deliverables checklist
        quote_text = (res.matched_quote_text or res.quote).strip()
        if res.decision == DecisionKey.HOSTING_AND_HANDOVER:
            low_q = quote_text.lower()
            if any(p in low_q for p in ("don't have", "do not have", "no domain", "no hosting")):
                include = False

        if not include:
            continue

        key = res.statement.strip().lower()
        if key in seen:
            continue
        seen.add(key)

        items.append(
            DeliverableItem(
                id=f"del-{idx}",
                label=res.statement.strip(),
                decision=res.decision,
                quote=quote_text,
                source_status="confirmed",
            )
        )
        idx += 1

    return items


def build_highlights(
    original_request: str,
    verification_results: list[VerificationResult],
    vague_flags: list[VagueTermFlag],
) -> list[HighlightSpan]:
    """Produce non-overlapping character-accurate highlights for the left panel.

    Unclear spans take priority over overlapping confirmed spans so ambiguity is never masked.
    """
    candidates: list[HighlightSpan] = []

    for res in verification_results:
        if res.status == PointVerificationStatus.REJECTED:
            continue
        if res.quote_start is None or res.quote_end is None:
            continue
        if res.quote_start < 0 or res.quote_end > len(original_request) or res.quote_start >= res.quote_end:
            continue

        status = "confirmed" if res.status == PointVerificationStatus.CONFIRMED else "unclear"
        label = DECISION_LABELS.get(res.decision, res.decision.value)
        if res.decision == DecisionKey.CONTENT and res.sub_part == ContentSubPart.IMAGES:
            label = "Content (Images)"
        elif res.decision == DecisionKey.CONTENT and res.sub_part == ContentSubPart.TEXT:
            label = "Content (Text)"

        candidates.append(
            HighlightSpan(
                start=res.quote_start,
                end=res.quote_end,
                text=original_request[res.quote_start:res.quote_end],
                status=status,  # type: ignore[arg-type]
                decision=res.decision,
                label=label,
                reason=res.evidence_note,
            )
        )

    # Include any detected vague term that wasn't already covered by a point highlight.
    for vf in vague_flags:
        if vf.start < 0 or vf.end > len(original_request) or vf.start >= vf.end:
            continue
        already_covered = any(c.start <= vf.start and vf.end <= c.end for c in candidates)
        if not already_covered:
            decision = (
                DecisionKey.DEADLINE
                if vf.category == "timeline"
                else DecisionKey.BUDGET
                if vf.category == "budget"
                else DecisionKey.LOOK_AND_FEEL
                if vf.category == "style"
                else DecisionKey.FEATURES
            )
            candidates.append(
                HighlightSpan(
                    start=vf.start,
                    end=vf.end,
                    text=original_request[vf.start:vf.end],
                    status="unclear",
                    decision=decision,
                    label=f"Vague ({vf.category})",
                    reason=vf.reason,
                )
            )

    # Resolve overlaps: prefer 'unclear' over 'confirmed', then longer span, then earlier start.
    candidates.sort(
        key=lambda s: (
            0 if s.status == "unclear" else 1,
            -(s.end - s.start),
            s.start,
        )
    )

    accepted: list[HighlightSpan] = []
    for span in candidates:
        overlaps = any(span.start < a.end and span.end > a.start for a in accepted)
        if not overlaps:
            accepted.append(span)

    accepted.sort(key=lambda s: s.start)
    return accepted
