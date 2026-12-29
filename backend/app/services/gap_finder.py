"""Nine-decision gap detection engine.

Evaluates the first 5 priority decisions (Pages, Features, Content [Text + Images],
Deadline, Definition of Done) and 4 additional decisions (Project Goal,
Look and Feel, Hosting and Handover, Budget).
"""

from __future__ import annotations

from app.models.schemas import (
    ClassificationStatus,
    ContentSubPart,
    ContentSubPartStatus,
    DecisionEvaluation,
    DecisionKey,
    PointVerificationStatus,
    VerificationResult,
)

# Ordered strictly by priority (1..9).
DECISION_META: tuple[tuple[DecisionKey, str, int, bool, str], ...] = (
    (
        DecisionKey.PAGES,
        "Pages",
        1,
        True,
        "No specific pages or screens were confirmed in the request.",
    ),
    (
        DecisionKey.FEATURES,
        "Features",
        2,
        True,
        "No specific interactive features or functionality were confirmed.",
    ),
    (
        DecisionKey.CONTENT,
        "Content",
        3,
        True,
        "Neither page text/copy nor images/media ownership was specified.",
    ),
    (
        DecisionKey.DEADLINE,
        "Deadline",
        4,
        True,
        "No target delivery date or timeline was specified.",
    ),
    (
        DecisionKey.DEFINITION_OF_DONE,
        "Definition of Done",
        5,
        True,
        "No acceptance criteria, launch checks, or sign-off approver were specified.",
    ),
    (
        DecisionKey.PROJECT_GOAL,
        "Project Goal",
        6,
        False,
        "The project's business purpose or measurable goal was not clearly stated.",
    ),
    (
        DecisionKey.LOOK_AND_FEEL,
        "Look and Feel",
        7,
        False,
        "No concrete design direction, brand guidelines, or reference sites were provided.",
    ),
    (
        DecisionKey.HOSTING_AND_HANDOVER,
        "Hosting and Handover",
        8,
        False,
        "Domain, hosting environment, and code/access handover were not mentioned.",
    ),
    (
        DecisionKey.BUDGET,
        "Budget",
        9,
        False,
        "No budget figure or approved spending range was provided.",
    ),
)

DECISION_LABELS: dict[DecisionKey, str] = {k: label for k, label, _, _, _ in DECISION_META}


def _dedupe_strings(items: list[str]) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    for item in items:
        s = item.strip()
        if s and s.lower() not in seen:
            seen.add(s.lower())
            out.append(s)
    return out


def _evaluate_content(
    results: list[VerificationResult],
) -> tuple[ClassificationStatus, list[ContentSubPartStatus], list[str], list[str], list[str], str | None]:
    """Evaluate Content independently across its two required parts: Text and Images."""
    content_results = [
        r
        for r in results
        if r.decision == DecisionKey.CONTENT and r.status != PointVerificationStatus.REJECTED
    ]

    sub_statuses: list[ContentSubPartStatus] = []
    all_confirmed: list[str] = []
    all_unclear: list[str] = []
    all_quotes: list[str] = []

    for part, label, missing_msg in (
        (ContentSubPart.TEXT, "Text & Copy", "Who writes the page text, descriptions, and any pricing/menu items is missing."),
        (ContentSubPart.IMAGES, "Images & Media", "Who provides photos, logo, graphics, or videos is missing."),
    ):
        part_items = [r for r in content_results if r.sub_part == part]
        conf = [r for r in part_items if r.status == PointVerificationStatus.CONFIRMED]
        uncl = [r for r in part_items if r.status == PointVerificationStatus.UNCLEAR]

        conf_stmts = _dedupe_strings([r.statement for r in conf])
        uncl_stmts = _dedupe_strings([r.statement for r in uncl])
        quotes = _dedupe_strings([r.matched_quote_text or r.quote for r in conf + uncl])

        all_confirmed.extend(conf_stmts)
        all_unclear.extend(uncl_stmts)
        all_quotes.extend(quotes)

        if conf and not uncl:
            status = ClassificationStatus.CONFIRMED
            note = None
        elif conf or uncl:
            status = ClassificationStatus.UNCLEAR
            note = missing_msg if not conf else "Some wording around this content item needs clarification."
        else:
            status = ClassificationStatus.MISSING
            note = missing_msg

        sub_statuses.append(
            ContentSubPartStatus(
                sub_part=part,
                label=label,
                status=status,
                confirmed_statements=conf_stmts,
                unclear_statements=uncl_stmts,
                evidence_quotes=quotes,
                missing_note=note,
            )
        )

    # Also catch any content point that could not be mapped to text vs images
    unclassified = [r for r in content_results if r.sub_part is None]
    if unclassified:
        all_unclear.extend(_dedupe_strings([r.statement for r in unclassified]))
        all_quotes.extend(_dedupe_strings([r.matched_quote_text or r.quote for r in unclassified]))

    text_status = sub_statuses[0].status
    img_status = sub_statuses[1].status

    if text_status == ClassificationStatus.CONFIRMED and img_status == ClassificationStatus.CONFIRMED and not unclassified:
        overall = ClassificationStatus.CONFIRMED
        missing_note = None
    elif text_status == ClassificationStatus.MISSING and img_status == ClassificationStatus.MISSING and not unclassified:
        overall = ClassificationStatus.MISSING
        missing_note = "Neither page text/copy nor images/media ownership was specified."
    else:
        overall = ClassificationStatus.UNCLEAR
        missing_parts = [sp.label for sp in sub_statuses if sp.status == ClassificationStatus.MISSING]
        if missing_parts:
            missing_note = f"Missing content detail: {', '.join(missing_parts)}."
        else:
            missing_note = "One or more content details need clarification."

    return (
        overall,
        sub_statuses,
        _dedupe_strings(all_confirmed),
        _dedupe_strings(all_unclear),
        _dedupe_strings(all_quotes),
        missing_note,
    )


def find_gaps(
    verification_results: list[VerificationResult],
) -> tuple[list[DecisionEvaluation], list[DecisionKey]]:
    """Aggregate Evidence Gate results into the 9 decision categories."""
    evaluations: list[DecisionEvaluation] = []
    missing_decisions: list[DecisionKey] = []

    for decision, label, priority, is_p5, default_missing in DECISION_META:
        if decision == DecisionKey.CONTENT:
            overall, sub_parts, conf_pts, uncl_pts, quotes, note = _evaluate_content(
                verification_results
            )
            evaluations.append(
                DecisionEvaluation(
                    decision=decision,
                    label=label,
                    priority=priority,
                    is_priority_five=is_p5,
                    status=overall,
                    confirmed_points=conf_pts,
                    unclear_points=uncl_pts,
                    evidence_quotes=quotes,
                    missing_note=note,
                    sub_parts=sub_parts,
                )
            )
            # Treat content as a gap whenever overall is missing (sub-part gap handled in brief/questions)
            if overall == ClassificationStatus.MISSING:
                missing_decisions.append(decision)
            continue

        relevant = [
            r
            for r in verification_results
            if r.decision == decision and r.status != PointVerificationStatus.REJECTED
        ]
        conf = [r for r in relevant if r.status == PointVerificationStatus.CONFIRMED]
        uncl = [r for r in relevant if r.status == PointVerificationStatus.UNCLEAR]

        conf_pts = _dedupe_strings([r.statement for r in conf])
        uncl_pts = _dedupe_strings([r.statement for r in uncl])
        quotes = _dedupe_strings([r.matched_quote_text or r.quote for r in conf + uncl])

        # Strict rule:
        # - Confirmed ONLY if at least one confirmed point AND no unresolved unclear points in this category.
        # - Exception for Pages & Features: if the client confirmed specific pages/features and ALSO mentioned
        #   a separate unclear one, keep the overall decision as UNCLEAR so the unresolved part isn't hidden!
        if conf and not uncl:
            status = ClassificationStatus.CONFIRMED
            note = None
        elif conf or uncl:
            status = ClassificationStatus.UNCLEAR
            note = (
                f"Some details are confirmed, but {len(uncl)} item(s) still need clarification."
                if conf
                else "Mentioned in the request, but wording is ambiguous or conditional."
            )
        else:
            status = ClassificationStatus.MISSING
            note = default_missing
            missing_decisions.append(decision)

        evaluations.append(
            DecisionEvaluation(
                decision=decision,
                label=label,
                priority=priority,
                is_priority_five=is_p5,
                status=status,
                confirmed_points=conf_pts,
                unclear_points=uncl_pts,
                evidence_quotes=quotes,
                missing_note=note,
            )
        )

    return evaluations, missing_decisions
