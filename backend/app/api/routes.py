"""REST API endpoints for BriefReady."""

from __future__ import annotations

import time
from collections import defaultdict, deque

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.config import Settings, get_settings
from app.models.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    HealthResponse,
    ProcessingMode,
)
from app.services.pipeline import run_analysis

router = APIRouter(prefix="/api", tags=["BriefReady"])

# Simple in-memory sliding-window rate limiter keyed by client IP (stores timestamps only, NO message content).
_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)
_WINDOW_SECONDS = 60.0


def reset_rate_limits() -> None:
    """Clear in-memory rate limit buckets (useful in automated tests)."""
    _RATE_BUCKETS.clear()


def _enforce_rate_limit(request: Request, settings: Settings) -> None:
    forwarded = request.headers.get("x-forwarded-for", "")
    client_ip = (
        forwarded.split(",")[0].strip()
        if forwarded
        else (request.client.host if request.client else "unknown")
    )
    now = time.monotonic()
    bucket = _RATE_BUCKETS[client_ip]

    while bucket and (now - bucket[0]) > _WINDOW_SECONDS:
        bucket.popleft()

    if len(bucket) >= settings.rate_limit_per_minute:
        retry_after = max(1, int(_WINDOW_SECONDS - (now - bucket[0])))
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Please wait a moment before analysing another request.",
            headers={"Retry-After": str(retry_after)},
        )
    bucket.append(now)


def _health_payload(settings: Settings) -> HealthResponse:
    mode = ProcessingMode.AI_VERIFIED if settings.ai_configured else ProcessingMode.RULES_ONLY
    return HealthResponse(
        status="ok",
        ai_configured=settings.ai_configured,
        mode=mode,
        model=settings.gemini_model,
        version=settings.app_version,
    )


@router.get("/health", response_model=HealthResponse)
async def health_get(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Health check (GET) for Render / uptime monitors."""
    return _health_payload(settings)


@router.post("/health", response_model=HealthResponse)
async def health_post(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Health check (POST) per API specification."""
    return _health_payload(settings)


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_request(
    payload: AnalyzeRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
) -> AnalyzeResponse:
    """Analyse an unstructured client project request without storing or logging its content."""
    _enforce_rate_limit(request, settings)

    raw_text = payload.text
    if not raw_text or not raw_text.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Please paste a non-empty project request to analyse.",
        )

    if len(raw_text) > settings.max_request_length:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=(
                f"Request is too long ({len(raw_text):,} characters). "
                f"Please limit requests to {settings.max_request_length:,} characters."
            ),
        )

    # Pass raw_text untouched to preserve original text verbatim.
    return await run_analysis(raw_text, settings)
