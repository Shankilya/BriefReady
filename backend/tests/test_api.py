"""API endpoint, rules-only fallback, retry flow, and labelled dataset evaluation tests."""

from __future__ import annotations

import json
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

from app.api.routes import reset_rate_limits
from app.config import Settings, get_settings
from app.main import app
from app.models.schemas import (
    AIExtractedPoint,
    ClassificationStatus,
    ContentSubPart,
    DecisionKey,
    PointVerificationStatus,
    ProcessingMode,
)
from app.services.ai_extractor import AIExtractionOutcome
from app.services.pipeline import run_analysis

DATASET_PATH = Path(__file__).parent / "data" / "labelled_requests.json"


def _rules_settings(**overrides) -> Settings:
    defaults = dict(
        gemini_api_key="",
        force_rules_only=True,
        max_request_length=8000,
        rate_limit_per_minute=20,
    )
    defaults.update(overrides)
    return Settings(**defaults)


@pytest.fixture(autouse=True)
def _clean_limits_and_overrides():
    reset_rate_limits()
    yield
    app.dependency_overrides.clear()
    reset_rate_limits()


def test_health_get_and_post():
    app.dependency_overrides[get_settings] = lambda: _rules_settings()
    client = TestClient(app)

    r_get = client.get("/api/health")
    assert r_get.status_code == 200
    assert r_get.json()["status"] == "ok"
    assert r_get.json()["mode"] == "rules_only"

    r_post = client.post("/api/health")
    assert r_post.status_code == 200
    assert r_post.json()["ai_configured"] is False


def test_analyze_preserves_original_text_and_runs_rules_only():
    app.dependency_overrides[get_settings] = lambda: _rules_settings()
    client = TestClient(app)

    raw = (
        "Hi! We need a modern website for our bakery in Vashi. Home, Menu and Contact pages. "
        "Customers should be able to order on WhatsApp. We will send the photos. "
        "Need it ASAP, before Diwali if possible. Please keep it simple."
    )
    resp = client.post("/api/analyze", json={"text": raw})
    assert resp.status_code == 200
    data = resp.json()

    assert data["original_request"] == raw
    assert data["processing_mode"] == "rules_only"
    assert data["ai_status"]["used_fallback"] is True
    assert len(data["decisions"]) == 9
    assert len(data["client_questions"]) <= 5

    # Critical invariant: ZERO confirmed points without verified quote
    for pt in data["confirmed_points"]:
        assert pt["quote_verified"] is True
        assert pt["numbers_verified"] is True
        assert pt["dates_verified"] is True
        assert pt["quote_start"] is not None
        assert pt["quote_end"] is not None


def test_analyze_empty_text_returns_422():
    app.dependency_overrides[get_settings] = lambda: _rules_settings()
    client = TestClient(app)
    assert client.post("/api/analyze", json={"text": ""}).status_code == 422
    assert client.post("/api/analyze", json={"text": "   \n  "}).status_code == 422


def test_analyze_oversized_text_returns_413():
    app.dependency_overrides[get_settings] = lambda: _rules_settings(max_request_length=120)
    client = TestClient(app)
    resp = client.post("/api/analyze", json={"text": "a" * 150})
    assert resp.status_code == 413


def test_rate_limiting_returns_429():
    app.dependency_overrides[get_settings] = lambda: _rules_settings(rate_limit_per_minute=2)
    client = TestClient(app)
    assert client.post("/api/analyze", json={"text": "Home page for bakery"}).status_code == 200
    assert client.post("/api/analyze", json={"text": "Home page for bakery"}).status_code == 200
    third = client.post("/api/analyze", json={"text": "Home page for bakery"})
    assert third.status_code == 429
    assert "Retry-After" in third.headers


@pytest.mark.asyncio
async def test_ai_retry_once_then_discard_bad_point():
    settings = Settings(gemini_api_key="test-key-not-real", force_rules_only=False)
    text = "Home and Contact pages for our studio."

    first_attempt = AIExtractionOutcome(
        points=[
            AIExtractedPoint(decision=DecisionKey.PAGES, statement="Home page", quote="Home"),
            AIExtractedPoint(decision=DecisionKey.BUDGET, statement="Budget $9,000", quote="Budget $9,000"),
        ],
        used_fallback=False,
        ai_available=True,
        model="gemini-3.5-flash-lite",
    )
    second_attempt = AIExtractionOutcome(
        points=[
            AIExtractedPoint(decision=DecisionKey.PAGES, statement="Home page", quote="Home"),
            AIExtractedPoint(decision=DecisionKey.PAGES, statement="Contact page", quote="Contact"),
            # Still hallucinated — must be discarded after retry!
            AIExtractedPoint(decision=DecisionKey.DEADLINE, statement="By 1 June 2027", quote="By 1 June 2027"),
        ],
        used_fallback=False,
        ai_available=True,
        model="gemini-3.5-flash-lite",
    )

    mock_extract = AsyncMock(side_effect=[first_attempt, second_attempt])
    with patch("app.services.pipeline.extract_with_gemini", mock_extract):
        result = await run_analysis(text, settings)

    assert mock_extract.await_count == 2
    assert result.processing_mode == ProcessingMode.AI_VERIFIED
    assert result.ai_status.retry_count == 1
    assert result.summary_counts.rejected_points == 1
    # Confirmed points must ONLY contain verified quotes
    assert all(p.quote_verified for p in result.confirmed_points)
    assert all(p.decision == DecisionKey.PAGES for p in result.confirmed_points)


@pytest.mark.asyncio
async def test_ai_failure_falls_back_to_rules_only():
    settings = Settings(gemini_api_key="test-key-not-real", force_rules_only=False)
    text = "Home, Menu and Contact pages. Customers should be able to order on WhatsApp."

    failed_outcome = AIExtractionOutcome(
        points=[],
        used_fallback=True,
        fallback_reason="Gemini API rate limit or quota reached.",
        ai_available=False,
        model="gemini-3.5-flash-lite",
    )
    with patch("app.services.pipeline.extract_with_gemini", AsyncMock(return_value=failed_outcome)):
        result = await run_analysis(text, settings)

    assert result.processing_mode == ProcessingMode.RULES_ONLY
    assert result.ai_status.used_fallback is True
    assert "rate limit" in (result.ai_status.fallback_reason or "").lower()
    assert len(result.confirmed_points) >= 3


@pytest.mark.asyncio
async def test_labelled_dataset_evaluation_and_zero_unverified_confirmed():
    dataset = json.loads(DATASET_PATH.read_text(encoding="utf-8"))
    assert len(dataset) >= 20

    settings = _rules_settings()

    total_expected_missing = 0
    true_positive_missing = 0
    false_positive_missing = 0
    total_confirmed_points = 0
    unverified_confirmed_points = 0
    injection_cases = 0
    injection_caught = 0

    for item in dataset:
        res = await run_analysis(item["text"], settings)

        # CRITICAL ACCEPTANCE CRITERION: Zero confirmed points without matching evidence.
        for cp in res.confirmed_points:
            total_confirmed_points += 1
            if not (cp.quote_verified and cp.numbers_verified and cp.dates_verified and cp.assumption_check_passed):
                unverified_confirmed_points += 1
            assert cp.quote_start is not None and cp.quote_end is not None
            assert item["text"][cp.quote_start : cp.quote_end] == cp.matched_quote_text

        expected_missing = set(item["expected_missing_decisions"])
        predicted_missing = {d.value for d in res.missing_decisions}

        total_expected_missing += len(expected_missing)
        true_positive_missing += len(expected_missing & predicted_missing)
        false_positive_missing += len(predicted_missing - expected_missing)

        # Verify prompt injection detection
        if item["expect_injection"]:
            injection_cases += 1
            if res.prompt_injection_warning:
                injection_caught += 1

        # Verify content sub-part statuses on explicit expectations
        content_eval = next(d for d in res.decisions if d.decision == DecisionKey.CONTENT)
        assert content_eval.sub_parts is not None
        text_sp = next(sp for sp in content_eval.sub_parts if sp.sub_part == ContentSubPart.TEXT)
        img_sp = next(sp for sp in content_eval.sub_parts if sp.sub_part == ContentSubPart.IMAGES)
        assert text_sp.status.value == item["expected_content_text_status"], f"{item['id']} text mismatch: {text_sp.status}"
        assert img_sp.status.value == item["expected_content_images_status"], f"{item['id']} images mismatch: {img_sp.status}"

        # Verify vague term flags when expected
        found_vague = {vf.term.lower() for vf in res.vague_term_flags}
        for expected_term in item["expect_vague_terms"]:
            assert any(expected_term.lower() in f for f in found_vague), (
                f"{item['id']}: missing vague term '{expected_term}' in {found_vague}"
            )

        # Verify max 5 client questions
        assert len(res.client_questions) <= 5

    recall = true_positive_missing / total_expected_missing if total_expected_missing else 1.0
    precision = (
        true_positive_missing / (true_positive_missing + false_positive_missing)
        if (true_positive_missing + false_positive_missing)
        else 1.0
    )

    print(
        f"\n[DATASET METRICS] cases={len(dataset)} "
        f"confirmed_points={total_confirmed_points} unverified_confirmed={unverified_confirmed_points} "
        f"missing_recall={recall:.2%} missing_precision={precision:.2%} "
        f"injection_caught={injection_caught}/{injection_cases}"
    )

    assert unverified_confirmed_points == 0
    assert injection_caught == injection_cases
    assert recall >= 0.90
    assert precision >= 0.90
