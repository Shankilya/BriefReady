"""Tests for structured brief, deliverables checklist, and question prioritisation."""

from app.models.schemas import (
    AIExtractedPoint,
    ClassificationStatus,
    ContentSubPart,
    DecisionKey,
)
from app.services.brief_builder import (
    TO_BE_CONFIRMED,
    build_brief,
    build_deliverables_checklist,
    build_highlights,
)
from app.services.evidence_gate import verify_all_points
from app.services.gap_finder import find_gaps
from app.services.question_generator import generate_questions
from app.services.rules_extractor import extract_with_rules
from app.utils.vague_terms import detect_vague_terms

DEMO_REQUEST = (
    "Hi! We need a modern website for our bakery in Vashi. Home, Menu and Contact pages. "
    "Customers should be able to order on WhatsApp. We will send the photos. "
    "Need it ASAP, before Diwali if possible. Please keep it simple."
)


def test_demo_scenario_brief_checklist_questions():
    pts = extract_with_rules(DEMO_REQUEST)
    verified = verify_all_points(DEMO_REQUEST, pts)
    decisions, missing = find_gaps(verified)
    vague = detect_vague_terms(DEMO_REQUEST)
    brief = build_brief(decisions, verified)
    checklist = build_deliverables_checklist(verified)
    questions = generate_questions(DEMO_REQUEST, decisions, vague)
    highlights = build_highlights(DEMO_REQUEST, verified, vague)

    # Unresolved fields must say "To be confirmed"
    assert brief.deadline.value == TO_BE_CONFIRMED
    assert brief.design_direction.value == TO_BE_CONFIRMED
    assert brief.definition_of_completion.value == TO_BE_CONFIRMED
    assert brief.hosting_and_handover.value == TO_BE_CONFIRMED
    assert brief.budget.value == TO_BE_CONFIRMED

    # Confirmed pages & features present
    assert "Home" in brief.confirmed_pages.value
    assert "Menu" in brief.confirmed_pages.value
    assert "Contact" in brief.confirmed_pages.value
    assert "WhatsApp" in brief.confirmed_features.value

    # Missing decisions include DoD, Hosting, Budget
    assert DecisionKey.DEFINITION_OF_DONE in missing
    assert DecisionKey.HOSTING_AND_HANDOVER in missing
    assert DecisionKey.BUDGET in missing

    # Content sub-parts: images confirmed, text missing
    assert "Images & Media:" in brief.content_requirements.value
    assert "Text & Copy: To be confirmed" in brief.content_requirements.value

    # Checklist contains ONLY supported confirmed items (no invented SEO, analytics, etc.)
    labels = [c.label.lower() for c in checklist]
    assert any("home" in l for l in labels)
    assert any("menu" in l for l in labels)
    assert any("contact" in l for l in labels)
    assert any("whatsapp" in l for l in labels)
    assert not any("seo" in l for l in labels)
    assert not any("analytics" in l for l in labels)
    assert not any("payment" in l for l in labels)

    # Questions capped at 5 and hit key demo gaps
    assert 1 <= len(questions) <= 5
    q_text = " ".join(q.question.lower() for q in questions)
    assert "menu items and prices" in q_text or "page text" in q_text
    assert "date" in q_text
    assert "finished" in q_text or "approval" in q_text
    assert "modern" in q_text and "simple" in q_text
    assert "domain" in q_text and "hosting" in q_text

    # Highlights align verbatim to original request and never overlap
    prev_end = -1
    for h in highlights:
        assert DEMO_REQUEST[h.start : h.end] == h.text
        assert h.start >= prev_end
        prev_end = h.end


def test_unclear_point_never_enters_deliverables_checklist():
    text = "We might need a blog and maybe online payments."
    pts = [
        AIExtractedPoint(
            decision=DecisionKey.FEATURES,
            statement="Blog",
            quote="might need a blog",
        ),
        AIExtractedPoint(
            decision=DecisionKey.FEATURES,
            statement="Online payments",
            quote="maybe online payments",
        ),
    ]
    verified = verify_all_points(text, pts)
    checklist = build_deliverables_checklist(verified)
    assert checklist == []
    decisions, _ = find_gaps(verified)
    feat = next(d for d in decisions if d.decision == DecisionKey.FEATURES)
    assert feat.status == ClassificationStatus.UNCLEAR


def test_questions_skip_confirmed_decisions():
    text = "Pages: Home, Contact. Budget is ₹40,000. We will provide all text and photos."
    pts = [
        AIExtractedPoint(decision=DecisionKey.PAGES, statement="Home page", quote="Home"),
        AIExtractedPoint(decision=DecisionKey.PAGES, statement="Contact page", quote="Contact"),
        AIExtractedPoint(decision=DecisionKey.BUDGET, statement="Budget ₹40,000", quote="Budget is ₹40,000"),
        AIExtractedPoint(decision=DecisionKey.CONTENT, sub_part=ContentSubPart.TEXT, statement="Client provides text", quote="We will provide all text"),
        AIExtractedPoint(decision=DecisionKey.CONTENT, sub_part=ContentSubPart.IMAGES, statement="Client provides photos", quote="photos"),
    ]
    verified = verify_all_points(text, pts)
    decisions, _ = find_gaps(verified)
    questions = generate_questions(text, decisions, [])
    assert len(questions) <= 5
    asked = {q.decision for q in questions}
    assert DecisionKey.PAGES not in asked
    assert DecisionKey.BUDGET not in asked
    assert DecisionKey.CONTENT not in asked
