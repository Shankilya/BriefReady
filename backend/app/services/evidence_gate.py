"""Independent Evidence Gate verification engine.

AI can propose candidate requirements, but ONLY this module determines whether
each extracted point is Confirmed, Unclear, or Rejected.
"""

from __future__ import annotations

import re

from app.models.schemas import (
    AIExtractedPoint,
    ContentSubPart,
    DecisionKey,
    PointVerificationStatus,
    VerificationResult,
)
from app.utils.text_normalizer import (
    extract_currency_markers,
    extract_date_tokens,
    extract_numbers,
    find_quote_span,
    is_primarily_injection,
)
from app.utils.vague_terms import find_vague_terms_in_quote

# Words that represent specific commitments/deliverables which MUST be grounded in the quote
# if the AI inserts them into `statement`.
_SPECIFIC_CLAIM_TOKENS: tuple[str, ...] = (
    "seo", "analytics", "stripe", "razorpay", "paypal", "payment", "checkout",
    "cart", "login", "signup", "authentication", "auth", "admin", "dashboard",
    "blog", "cms", "wordpress", "shopify", "webflow", "react", "nextjs", "flutter",
    "ios", "android", "database", "hosting", "domain", "ssl", "cdn", "email",
    "newsletter", "chatbot", "multilingual", "hindi", "marathi", "french",
    "booking", "calendar", "reservation", "whatsapp", "instagram", "facebook",
    "youtube", "map", "maps", "gallery", "portfolio", "pricing", "testimonials",
    "faq", "privacy", "terms", "careers", "invoice", "pdf", "api", "crm",
    "figma", "wireframe", "prototype", "logo", "branding", "copywriting",
    "maintenance", "support", "warranty", "refund", "training", "documentation",
    "wcag", "accessibility", "gdpr", "hipaa", "lighthouse", "staging",
    "vercel", "netlify", "aws", "azure", "gcp", "render", "heroku",
    "home", "about", "menu", "contact", "services", "products", "shop", "store",
    "storefront", "checkout", "faq", "reviews", "location",
)

# Phrases that explicitly indicate hedging, conflict, or conditional meaning in the quote.
_CONDITIONAL_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\bif\s+possible\b", re.I),
    re.compile(r"\bmaybe\b|\bmight\b|\bprobably\b|\bperhaps\b|\bhopefully\b|\bideally\b", re.I),
    re.compile(r"\btentative(?:ly)?\b|\btbd\b|\bto\s+be\s+(?:decided|confirmed)\b", re.I),
    re.compile(r"\bnot\s+(?:yet\s+)?sure\b|\bunsure\b|\bundecided\b|\bpending\b", re.I),
    re.compile(r"\bwe(?:'ll|\s+will)\s+(?:see|decide|confirm|check|let\s+you\s+know)\b", re.I),
    re.compile(r"\bdepends?\s+(?:on|upon)\b|\bsubject\s+to\b|\bunless\b", re.I),
    re.compile(r"\beither\b.{1,40}\bor\b", re.I),
    re.compile(r"\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow)\s+or\s+", re.I),
    re.compile(r"\b(?:\$|₹|rs\.?)\s*\d[\d,]*\s+or\s+(?:\$|₹|rs\.?)\s*\d[\d,]*", re.I),
    re.compile(r"\bwe\s+haven't\s+decided\b|\bnot\s+final(?:ized)?\b|\bopen\s+to\s+suggestions?\b", re.I),
    re.compile(r"\b(could|would)\s+be\s+(nice|great|good|helpful)\b|\bnice\s+to\s+have\b", re.I),
)

_QUESTION_FORM_RE = re.compile(r"\?\s*$")

# Conflicting statement signals inside a single quote (e.g. "keep it simple but also add everything")
_CONFLICT_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (
        re.compile(r"\b(asap|urgent|urgently|immediately|rush)\b.{0,50}\b(no\s+rush|not\s+urgent|whenever|next\s+month|flexible|if\s+possible)\b", re.I),
        "Conflicting urgency and flexibility wording in the same clause.",
    ),
    (
        re.compile(r"\b(fixed|strict|hard)\b.{0,30}\b(flexible|maybe|tentative|if\s+possible|around|roughly)\b", re.I),
        "Conflicting commitment terms (fixed vs tentative).",
    ),
)

# Infer content sub-part safely if omitted by AI extractor.
_TEXT_CONTENT_RE = re.compile(
    r"\b(text|copy|copywriting|written|write|content\s+writing|articles?|blogs?|descriptions?|bios?|menu\s+items?|prices?|pricing\s+list|faqs?|captions?|translations?|headlines?|wording)\b",
    re.I,
)
_IMAGE_CONTENT_RE = re.compile(
    r"\b(photos?|photographs?|images?|pictures?|pics?|logo|icons?|illustrations?|graphics?|videos?|reels?|banner|headshots?|screenshots?|media|assets?|branding\s+files?)\b",
    re.I,
)


def _infer_content_sub_part(point: AIExtractedPoint) -> ContentSubPart | None:
    if point.decision != DecisionKey.CONTENT:
        return None
    if point.sub_part is not None:
        return point.sub_part
    combined = f"{point.quote} {point.statement}"
    has_text = bool(_TEXT_CONTENT_RE.search(combined))
    has_img = bool(_IMAGE_CONTENT_RE.search(combined))
    if has_img and not has_text:
        return ContentSubPart.IMAGES
    if has_text and not has_img:
        return ContentSubPart.TEXT
    # Default conservatively based on quote only
    if _IMAGE_CONTENT_RE.search(point.quote):
        return ContentSubPart.IMAGES
    if _TEXT_CONTENT_RE.search(point.quote):
        return ContentSubPart.TEXT
    return None


def _check_numbers_and_dates(
    statement: str, quote: str
) -> tuple[bool, bool, list[str]]:
    """Verify every number, currency, and date mentioned in `statement` exists in `quote`."""
    unsupported: list[str] = []

    stmt_numbers = extract_numbers(statement)
    quote_numbers = extract_numbers(quote)
    numbers_ok = True
    for num in sorted(stmt_numbers):
        if num not in quote_numbers:
            numbers_ok = False
            unsupported.append(f"number:{num}")

    stmt_currencies = extract_currency_markers(statement)
    quote_currencies = extract_currency_markers(quote)
    for cur in sorted(stmt_currencies):
        if cur not in quote_currencies:
            numbers_ok = False
            unsupported.append(f"currency:{cur}")

    stmt_dates = extract_date_tokens(statement)
    quote_dates = extract_date_tokens(quote)
    dates_ok = True
    for dt in sorted(stmt_dates):
        if dt not in quote_dates:
            dates_ok = False
            unsupported.append(f"date:{dt}")

    return numbers_ok, dates_ok, unsupported


def _check_ungrounded_claims(statement: str, quote: str) -> list[str]:
    """Detect specific domain deliverables/features injected in `statement` without support in `quote`."""
    stmt_lower = statement.lower()
    quote_lower = quote.lower()
    ungrounded: list[str] = []

    for token in _SPECIFIC_CLAIM_TOKENS:
        pat = re.compile(rf"\b{re.escape(token)}s?\b", re.I)
        if pat.search(stmt_lower) and not pat.search(quote_lower):
            # Allow harmless synonym pairs
            if token == "logo" and re.search(r"\bbrand(?:ing)?\b", quote_lower):
                continue
            if token == "pricing" and re.search(r"\bprices?\b", quote_lower):
                continue
            if token == "map" and re.search(r"\bmaps?\b|\blocation\b", quote_lower):
                continue
            if token == "location" and re.search(r"\baddress\b|\bin\s+[a-z]+\b", quote_lower):
                continue
            if token == "auth" and re.search(r"\blog\s?in\b|\bsign\s?(?:in|up)\b|\baccounts?\b", quote_lower):
                continue
            if token == "authentication" and re.search(r"\blog\s?in\b|\bsign\s?(?:in|up)\b|\baccounts?\b", quote_lower):
                continue
            if token == "checkout" and re.search(r"\border(?:ing)?\b|\bbuy\b|\bpay\b", quote_lower):
                # Only allow checkout if quote says checkout/buy/pay; ordering on WhatsApp is NOT checkout!
                if re.search(r"\bwhatsapp\b", quote_lower):
                    ungrounded.append(f"assumption:{token}")
                continue
            if token == "payment" and re.search(r"\bpay\b|\brazorpay\b|\bstripe\b|\bupi\b|\bpaypal\b", quote_lower):
                continue
            ungrounded.append(f"assumption:{token}")

    return ungrounded


def _has_conflict_or_condition(text: str) -> tuple[bool, list[str]]:
    reasons: list[str] = []
    for pat in _CONDITIONAL_PATTERNS:
        m = pat.search(text)
        if m:
            reasons.append(m.group(0))
    for pat, msg in _CONFLICT_PATTERNS:
        if pat.search(text):
            reasons.append(msg)
    if _QUESTION_FORM_RE.search(text.strip()):
        reasons.append("phrased as a question rather than a confirmed requirement")
    return bool(reasons), reasons


def _has_statement_only_vagueness(quote_text: str, full_text: str, start: int, end: int) -> list[str]:
    """Return vague terms in the quote or immediate trailing conditional clause."""
    flags = find_vague_terms_in_quote(quote_text, full_text=full_text, quote_start=start, quote_end=end)
    terms: list[str] = []
    seen: set[str] = set()
    for f in flags:
        low = f.term.lower()
        if low not in seen:
            seen.add(low)
            terms.append(f.term)
    return terms


def _clause_has_external_condition(
    full_text: str, start: int, end: int, decision: DecisionKey
) -> list[str]:
    """Check if the sentence/clause directly surrounding the quote qualifies it as uncertain."""
    # Find sentence boundary around [start, end]
    sent_start = max(
        full_text.rfind(".", 0, start),
        full_text.rfind("!", 0, start),
        full_text.rfind("\n", 0, start),
    ) + 1
    next_period = full_text.find(".", end)
    next_excl = full_text.find("!", end)
    next_nl = full_text.find("\n", end)
    candidates = [i for i in (next_period, next_excl, next_nl) if i != -1]
    sent_end = min(candidates) if candidates else len(full_text)

    clause = full_text[sent_start:sent_end].strip()

    # For deadline, look_and_feel, budget, and definition_of_done, check clause-level conditionals
    if decision in (
        DecisionKey.DEADLINE,
        DecisionKey.BUDGET,
        DecisionKey.DEFINITION_OF_DONE,
        DecisionKey.LOOK_AND_FEEL,
    ):
        found, reasons = _has_conflict_or_condition(clause)
        if found:
            return reasons
    return []


def verify_point(
    original_request: str,
    point: AIExtractedPoint,
    point_index: int,
    retried: bool = False,
) -> VerificationResult:
    """Independently verify one candidate point against the original request text."""
    sub_part = _infer_content_sub_part(point)
    quote = point.quote.strip()
    statement = point.statement.strip()

    # A. Reject prompt-injection snippets outright
    if is_primarily_injection(quote):
        return VerificationResult(
            point_index=point_index,
            decision=point.decision,
            sub_part=sub_part,
            statement=statement,
            quote=quote,
            suggested_interpretation=point.suggested_interpretation,
            quote_verified=False,
            numbers_verified=False,
            dates_verified=False,
            assumption_check_passed=False,
            prompt_injection_detected=True,
            rejection_reason="Supporting quote is an embedded instruction/prompt-injection attempt, not a client requirement.",
            status=PointVerificationStatus.REJECTED,
            evidence_note="Rejected by Evidence Gate: embedded instruction ignored.",
            retried=retried,
        )

    # A. Verify exact quote exists in original request
    span = find_quote_span(original_request, quote)
    if span is None:
        return VerificationResult(
            point_index=point_index,
            decision=point.decision,
            sub_part=sub_part,
            statement=statement,
            quote=quote,
            suggested_interpretation=point.suggested_interpretation,
            quote_verified=False,
            numbers_verified=False,
            dates_verified=False,
            assumption_check_passed=False,
            rejection_reason="Supporting quote was not found verbatim in the original request.",
            status=PointVerificationStatus.REJECTED,
            evidence_note="Rejected by Evidence Gate: quote does not match original request.",
            retried=retried,
        )

    start, end, matched_text = span

    # B. Verify all numbers, currencies, and dates in statement appear in quote
    numbers_ok, dates_ok, unsupported_tokens = _check_numbers_and_dates(statement, matched_text)

    # C. Verify statement does not inject ungrounded specific claims/assumptions
    ungrounded_claims = _check_ungrounded_claims(statement, matched_text)
    assumption_ok = len(ungrounded_claims) == 0
    all_unsupported = unsupported_tokens + ungrounded_claims

    if not numbers_ok or not dates_ok or not assumption_ok:
        reasons = []
        if not numbers_ok:
            reasons.append("numeric/currency detail not present in supporting quote")
        if not dates_ok:
            reasons.append("date/timeline detail not present in supporting quote")
        if not assumption_ok:
            reasons.append("statement introduces ungrounded requirements absent from the quote")
        return VerificationResult(
            point_index=point_index,
            decision=point.decision,
            sub_part=sub_part,
            statement=statement,
            quote=quote,
            suggested_interpretation=point.suggested_interpretation,
            quote_verified=True,
            quote_start=start,
            quote_end=end,
            matched_quote_text=matched_text,
            numbers_verified=numbers_ok,
            dates_verified=dates_ok,
            assumption_check_passed=assumption_ok,
            unsupported_tokens=all_unsupported,
            rejection_reason="; ".join(reasons).capitalize() + ".",
            status=PointVerificationStatus.REJECTED,
            evidence_note=f"Rejected by Evidence Gate: {'; '.join(reasons)} ({', '.join(all_unsupported)}).",
            retried=retried,
        )

    # D. Check for vague, subjective, conditional, or conflicting phrasing
    vague_terms = _has_statement_only_vagueness(matched_text, original_request, start, end)
    has_cond, cond_reasons = _has_conflict_or_condition(matched_text)
    ext_cond_reasons = _clause_has_external_condition(original_request, start, end, point.decision)

    all_uncertainty_reasons: list[str] = []
    for t in vague_terms:
        if t.lower() not in [r.lower() for r in all_uncertainty_reasons]:
            all_uncertainty_reasons.append(t)
    for r in cond_reasons + ext_cond_reasons:
        if r.lower() not in [x.lower() for x in all_uncertainty_reasons]:
            all_uncertainty_reasons.append(r)

    # Special semantic rules:
    # - A 'deadline' point that contains no concrete date/month/weekday/event/number is ALWAYS unclear (e.g. "ASAP", "quickly", "soon").
    if point.decision == DecisionKey.DEADLINE:
        has_concrete_anchor = bool(extract_date_tokens(matched_text)) or bool(
            re.search(r"\b\d+\s*(day|week|month|hour|hr)s?\b", matched_text, re.I)
        )
        if not has_concrete_anchor and "no concrete date" not in all_uncertainty_reasons:
            all_uncertainty_reasons.append("no concrete calendar date or duration")

    # - A 'budget' point with no numeric value/currency is ALWAYS unclear (e.g. "reasonable budget").
    if point.decision == DecisionKey.BUDGET:
        has_numeric_budget = bool(extract_numbers(matched_text)) and bool(
            extract_currency_markers(matched_text)
            or re.search(r"\b(budget|cost|price|fee|pay|spend|k|lakh|crore)\b", matched_text, re.I)
        )
        if not has_numeric_budget and "no concrete budget figure" not in all_uncertainty_reasons:
            all_uncertainty_reasons.append("no concrete budget figure")

    # - A 'look_and_feel' point made solely of subjective words is unclear unless it gives concrete hex/font/reference links.
    if point.decision == DecisionKey.LOOK_AND_FEEL:
        has_concrete_design_spec = bool(
            re.search(r"#[0-9a-f]{3,6}\b|https?://|\b(brand\s+guidelines?|style\s+guide|figma|pdf)\b", matched_text, re.I)
        )
        if vague_terms and not has_concrete_design_spec:
            pass  # Already captured in all_uncertainty_reasons

    has_ambiguity = bool(all_uncertainty_reasons)

    # E. Final classification — STRICT invariant:
    #    Confirmed ONLY when quote_verified & numbers_verified & dates_verified & assumption_ok & NOT ambiguous.
    if has_ambiguity:
        return VerificationResult(
            point_index=point_index,
            decision=point.decision,
            sub_part=sub_part,
            statement=statement,
            quote=quote,
            suggested_interpretation=point.suggested_interpretation,
            quote_verified=True,
            quote_start=start,
            quote_end=end,
            matched_quote_text=matched_text,
            numbers_verified=True,
            dates_verified=True,
            assumption_check_passed=True,
            has_vague_or_conditional_language=True,
            vague_terms_found=all_uncertainty_reasons,
            status=PointVerificationStatus.UNCLEAR,
            evidence_note=f"Quote verified, but needs clarification ({', '.join(all_uncertainty_reasons)}).",
            retried=retried,
        )

    return VerificationResult(
        point_index=point_index,
        decision=point.decision,
        sub_part=sub_part,
        statement=statement,
        quote=quote,
        suggested_interpretation=point.suggested_interpretation,
        quote_verified=True,
        quote_start=start,
        quote_end=end,
        matched_quote_text=matched_text,
        numbers_verified=True,
        dates_verified=True,
        assumption_check_passed=True,
        has_vague_or_conditional_language=False,
        vague_terms_found=[],
        status=PointVerificationStatus.CONFIRMED,
        evidence_note="Verified verbatim quote with no unsupported claims or unresolved ambiguity.",
        retried=retried,
    )


def verify_all_points(
    original_request: str,
    points: list[AIExtractedPoint],
    retried: bool = False,
) -> list[VerificationResult]:
    """Verify every extracted point and deduplicate identical (decision, quote_start, quote_end) hits."""
    results: list[VerificationResult] = []
    seen_keys: set[tuple[DecisionKey, ContentSubPart | None, str]] = set()

    for idx, point in enumerate(points):
        res = verify_point(original_request, point, point_index=idx, retried=retried)
        # Keep rejected points visible in verification_results so judges/users can audit rejections.
        dedup_key = (res.decision, res.sub_part, (res.matched_quote_text or res.quote).strip().lower())
        if res.status != PointVerificationStatus.REJECTED and dedup_key in seen_keys:
            continue
        if res.status != PointVerificationStatus.REJECTED:
            seen_keys.add(dedup_key)
        results.append(res)

    return results
