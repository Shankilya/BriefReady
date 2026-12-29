"""Tests for nine-decision gap detection and Content (Text vs Images) split."""

from app.models.schemas import (
    AIExtractedPoint,
    ClassificationStatus,
    ContentSubPart,
    DecisionKey,
)
from app.services.evidence_gate import verify_all_points
from app.services.gap_finder import find_gaps


def test_nine_decisions_always_returned():
    decisions, missing = find_gaps([])
    assert len(decisions) == 9
    assert len(missing) == 9
    priority_five = [d for d in decisions if d.is_priority_five]
    assert [d.decision for d in priority_five] == [
        DecisionKey.PAGES,
        DecisionKey.FEATURES,
        DecisionKey.CONTENT,
        DecisionKey.DEADLINE,
        DecisionKey.DEFINITION_OF_DONE,
    ]


def test_content_images_confirmed_text_missing():
    text = "We will send the photos."
    pts = [
        AIExtractedPoint(
            decision=DecisionKey.CONTENT,
            sub_part=ContentSubPart.IMAGES,
            statement="Client will send the photos",
            quote="We will send the photos",
        )
    ]
    verified = verify_all_points(text, pts)
    decisions, missing = find_gaps(verified)
    content = next(d for d in decisions if d.decision == DecisionKey.CONTENT)
    assert content.status == ClassificationStatus.UNCLEAR
    assert content.sub_parts is not None
    text_sp = next(sp for sp in content.sub_parts if sp.sub_part == ContentSubPart.TEXT)
    img_sp = next(sp for sp in content.sub_parts if sp.sub_part == ContentSubPart.IMAGES)
    assert text_sp.status == ClassificationStatus.MISSING
    assert img_sp.status == ClassificationStatus.CONFIRMED
    assert DecisionKey.CONTENT not in missing


def test_content_both_confirmed():
    text = "We will provide all page text and we will send the photos."
    pts = [
        AIExtractedPoint(
            decision=DecisionKey.CONTENT,
            sub_part=ContentSubPart.TEXT,
            statement="Client will provide all page text",
            quote="We will provide all page text",
        ),
        AIExtractedPoint(
            decision=DecisionKey.CONTENT,
            sub_part=ContentSubPart.IMAGES,
            statement="Client will send the photos",
            quote="we will send the photos",
        ),
    ]
    verified = verify_all_points(text, pts)
    decisions, _ = find_gaps(verified)
    content = next(d for d in decisions if d.decision == DecisionKey.CONTENT)
    assert content.status == ClassificationStatus.CONFIRMED
