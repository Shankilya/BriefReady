"""Prioritised client question generator (strictly max 5 questions).

Rules:
- Address the most important unresolved decisions first.
- Prioritise Pages, Features, Content (Text/Images), Deadline, Definition of Done.
- Include Look & Feel when concrete subjective terms (e.g. "modern", "simple") need references.
- Never ask about a decision or sub-part the client already clearly confirmed.
- Plain, polite, copy-paste-ready client language.
"""

from __future__ import annotations

import re

from app.models.schemas import (
    ClassificationStatus,
    ClientQuestion,
    ContentSubPart,
    DecisionEvaluation,
    DecisionKey,
    VagueTermFlag,
)

MAX_QUESTIONS = 5


def _format_style_terms(vague_flags: list[VagueTermFlag]) -> list[str]:
    terms: list[str] = []
    seen: set[str] = set()
    for f in vague_flags:
        if f.category == "style":
            low = f.term.lower()
            if low not in seen:
                seen.add(low)
                terms.append(low)
    return terms[:3]


def _human_join(items: list[str]) -> str:
    if not items:
        return ""
    if len(items) == 1:
        return items[0]
    if len(items) == 2:
        return f"{items[0]} and {items[1]}"
    return ", ".join(items[:-1]) + f" and {items[-1]}"


def generate_questions(
    original_request: str,
    decisions: list[DecisionEvaluation],
    vague_flags: list[VagueTermFlag],
) -> list[ClientQuestion]:
    """Generate up to 5 prioritised, non-redundant clarification questions."""
    by_key = {d.decision: d for d in decisions}
    candidates: list[tuple[int, ClientQuestion]] = []
    lower_req = original_request.lower()

    def add(rank: int, decision: DecisionKey, question: str, reason: str, targets: str) -> None:
        candidates.append(
            (
                rank,
                ClientQuestion(
                    id=f"q-{len(candidates) + 1}",
                    priority=0,  # Re-numbered 1..5 after sorting
                    decision=decision,
                    question=question,
                    reason=reason,
                    targets_status=targets,  # type: ignore[arg-type]
                ),
            )
        )

    # 1. CONTENT (split Text vs Images — very high priority!)
    content = by_key[DecisionKey.CONTENT]
    if content.sub_parts:
        text_part = next(sp for sp in content.sub_parts if sp.sub_part == ContentSubPart.TEXT)
        img_part = next(sp for sp in content.sub_parts if sp.sub_part == ContentSubPart.IMAGES)

        if text_part.status != ClassificationStatus.CONFIRMED and img_part.status == ClassificationStatus.CONFIRMED:
            # Tailor naturally if a menu is mentioned (e.g. bakery / restaurant scenario)
            if re.search(r"\bmenu\b", lower_req):
                q = "Who will write the page text and provide the menu items and prices?"
            elif re.search(r"\b(products?|catalog|catalogue|shop|store)\b", lower_req):
                q = "Who will write the page text, product descriptions, and prices?"
            else:
                q = "Who will write and provide all the page text and descriptions?"
            add(
                10,
                DecisionKey.CONTENT,
                q,
                "Images/media are confirmed, but written text/copy is still unresolved.",
                "missing" if text_part.status == ClassificationStatus.MISSING else "unclear",
            )
        elif img_part.status != ClassificationStatus.CONFIRMED and text_part.status == ClassificationStatus.CONFIRMED:
            add(
                12,
                DecisionKey.CONTENT,
                "Who will provide the photos, logo, and any other images for the project?",
                "Written text is confirmed, but images/media ownership is unresolved.",
                "missing" if img_part.status == ClassificationStatus.MISSING else "unclear",
            )
        elif text_part.status != ClassificationStatus.CONFIRMED and img_part.status != ClassificationStatus.CONFIRMED:
            status = (
                "missing"
                if (text_part.status == ClassificationStatus.MISSING and img_part.status == ClassificationStatus.MISSING)
                else "unclear"
            )
            add(
                11,
                DecisionKey.CONTENT,
                "Who will provide the page text and images (such as photos and your logo), and when will they be ready?",
                "Neither text/copy nor visual asset ownership is confirmed.",
                status,
            )

    # 2. PAGES (Priority 1)
    pages = by_key[DecisionKey.PAGES]
    if pages.status == ClassificationStatus.MISSING:
        add(
            8,
            DecisionKey.PAGES,
            "Which exact pages or screens do you need included (for example: Home, About, Services, Contact)?",
            "No specific pages were confirmed in the request.",
            "missing",
        )
    elif pages.status == ClassificationStatus.UNCLEAR and not pages.confirmed_points:
        add(
            18,
            DecisionKey.PAGES,
            "Can you confirm the exact list of pages or screens you want included?",
            "Page scope was mentioned vaguely or conditionally.",
            "unclear",
        )

    # 3. FEATURES (Priority 2)
    features = by_key[DecisionKey.FEATURES]
    if features.status == ClassificationStatus.MISSING:
        add(
            9,
            DecisionKey.FEATURES,
            "What key actions should visitors be able to do on the site (for example: fill a contact form, book appointments, or pay online)?",
            "No specific features or user actions were confirmed.",
            "missing",
        )
    elif features.status == ClassificationStatus.UNCLEAR and not features.confirmed_points:
        add(
            19,
            DecisionKey.FEATURES,
            "Which features are must-haves for launch versus optional for a later phase?",
            "Feature wording contains uncertainty or open-ended scope.",
            "unclear",
        )

    # 4. DEADLINE (Priority 4)
    deadline = by_key[DecisionKey.DEADLINE]
    if deadline.status == ClassificationStatus.MISSING:
        add(
            20,
            DecisionKey.DEADLINE,
            "What exact date would you like the project to go live, and is that date fixed?",
            "No launch deadline was provided.",
            "missing",
        )
    elif deadline.status == ClassificationStatus.UNCLEAR:
        add(
            20,
            DecisionKey.DEADLINE,
            "What exact date must the website be live, and is that date fixed?",
            "The requested timeline uses urgent or conditional wording rather than a firm date.",
            "unclear",
        )

    # 5. DEFINITION OF DONE (Priority 5)
    dod = by_key[DecisionKey.DEFINITION_OF_DONE]
    if dod.status != ClassificationStatus.CONFIRMED:
        add(
            25,
            DecisionKey.DEFINITION_OF_DONE,
            "What must be working for you to consider the project finished, and who gives final approval?",
            "Acceptance criteria and sign-off authority are not confirmed.",
            "missing" if dod.status == ClassificationStatus.MISSING else "unclear",
        )

    # 6. LOOK AND FEEL (elevated right behind the top unresolved decisions when subjective style words were used!)
    look = by_key[DecisionKey.LOOK_AND_FEEL]
    style_terms = _format_style_terms(vague_flags)
    if look.status == ClassificationStatus.UNCLEAR and style_terms:
        joined_terms = _human_join(style_terms)
        add(
            30,
            DecisionKey.LOOK_AND_FEEL,
            f"Can you share two websites you like to explain what {joined_terms} mean to you?",
            f"Subjective style term(s) ({joined_terms}) need concrete visual references.",
            "unclear",
        )
    elif look.status == ClassificationStatus.MISSING:
        add(
            55,
            DecisionKey.LOOK_AND_FEEL,
            "Do you have brand colours, a style guide, or two reference websites whose look you like?",
            "No visual direction or references were shared.",
            "missing",
        )

    # 7. HOSTING & HANDOVER
    hosting = by_key[DecisionKey.HOSTING_AND_HANDOVER]
    if hosting.status != ClassificationStatus.CONFIRMED:
        add(
            35,
            DecisionKey.HOSTING_AND_HANDOVER,
            "Do you already have a domain and hosting?",
            "Domain, hosting, and handover ownership are not yet confirmed.",
            "missing" if hosting.status == ClassificationStatus.MISSING else "unclear",
        )

    # 8. BUDGET
    budget = by_key[DecisionKey.BUDGET]
    if budget.status != ClassificationStatus.CONFIRMED:
        add(
            45 if budget.status == ClassificationStatus.UNCLEAR else 50,
            DecisionKey.BUDGET,
            "What budget range have you allocated for this project?",
            "No concrete budget figure or range was confirmed.",
            "missing" if budget.status == ClassificationStatus.MISSING else "unclear",
        )

    # 9. PROJECT GOAL
    goal = by_key[DecisionKey.PROJECT_GOAL]
    if goal.status != ClassificationStatus.CONFIRMED:
        add(
            60,
            DecisionKey.PROJECT_GOAL,
            "What is the main outcome you want this project to achieve for your business?",
            "No explicit business objective was confirmed.",
            "missing" if goal.status == ClassificationStatus.MISSING else "unclear",
        )

    # Sort by priority rank and cap strictly at 5 questions.
    candidates.sort(key=lambda item: item[0])
    final_questions: list[ClientQuestion] = []
    for idx, (_, q) in enumerate(candidates[:MAX_QUESTIONS], start=1):
        final_questions.append(q.model_copy(update={"priority": idx, "id": f"q-{idx}"}))

    return final_questions
