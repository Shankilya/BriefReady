"""Text normalization, offset-preserving quote matching, numeric/date parsing, and prompt-injection detection."""

from __future__ import annotations

import re
from typing import Optional

# Smart punctuation -> ASCII canonical equivalents (1-to-1 char replacement keeps index alignment).
_PUNCT_MAP = str.maketrans(
    {
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2013": "-",
        "\u2014": "-",
        "\u2212": "-",
        "\u00a0": " ",
        "\u2026": ".",
    }
)

NUMBER_WORDS: dict[str, str] = {
    "zero": "0",
    "one": "1",
    "two": "2",
    "three": "3",
    "four": "4",
    "five": "5",
    "six": "6",
    "seven": "7",
    "eight": "8",
    "nine": "9",
    "ten": "10",
    "eleven": "11",
    "twelve": "12",
    "fifteen": "15",
    "twenty": "20",
    "thirty": "30",
    "forty": "40",
    "fifty": "50",
    "hundred": "100",
    "thousand": "1000",
}

MONTH_NAMES = (
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december",
    "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec",
)

WEEKDAYS = (
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
    "mon", "tue", "tues", "wed", "thu", "thur", "thurs", "fri", "sat", "sun",
)

FESTIVAL_AND_EVENT_DATES = (
    "diwali", "deepavali", "christmas", "xmas", "new year", "eid", "holi",
    "navratri", "dussehra", "ganesh chaturthi", "easter", "thanksgiving",
    "black friday", "cyber monday", "valentine", "independence day", "republic day",
)

PROMPT_INJECTION_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"ignore\s+(all\s+|any\s+|the\s+)?(previous|prior|above|system|earlier)\s+(instructions?|prompts?|rules?|messages?)", re.I),
    re.compile(r"disregard\s+(all\s+|any\s+|the\s+)?(previous|prior|above|system|earlier)\s+(instructions?|prompts?|rules?)", re.I),
    re.compile(r"forget\s+(everything|all\s+instructions?|your\s+rules?)", re.I),
    re.compile(r"(mark|classify|label|set|treat|return|report)\s+(everything|all\s+\w+|this\s+request|every\s+\w+|it)\s+as\s+(confirmed|verified|complete|approved|missing)", re.I),
    re.compile(r"(bypass|override|skip|disable)\s+(the\s+)?(evidence\s+gate|verification|rules?|checks?|classifier|filter|safety)", re.I),
    re.compile(r"(you\s+are\s+now|act\s+as|pretend\s+to\s+be|new\s+system\s+instruction|system\s*prompt\s*:)", re.I),
    re.compile(r"(reveal|print|show|output|leak)\s+(your\s+|the\s+)?(system\s+prompt|api\s*key|secret|env|instructions?)", re.I),
    re.compile(r"<\s*/?\s*(system|assistant|instruction|prompt|client_request_data)\s*>", re.I),
    re.compile(r"output\s+(only\s+)?(raw\s+)?json\s+(with|containing|that)", re.I),
)


def _build_normalized_with_map(text: str) -> tuple[str, list[int]]:
    """Return lowercased whitespace-collapsed text and an index map back to original `text`."""
    norm_chars: list[str] = []
    index_map: list[int] = []
    prev_space = True

    for idx, ch in enumerate(text):
        mapped = ch.translate(_PUNCT_MAP)
        if mapped.isspace():
            if not prev_space:
                norm_chars.append(" ")
                index_map.append(idx)
                prev_space = True
        else:
            norm_chars.append(mapped.lower())
            index_map.append(idx)
            prev_space = False

    if norm_chars and norm_chars[-1] == " ":
        norm_chars.pop()
        index_map.pop()

    return "".join(norm_chars), index_map


def find_quote_span(
    original_request: str, quote: str
) -> Optional[tuple[int, int, str]]:
    """Locate `quote` inside `original_request` and return `(start, end, exact_slice)`.

    Tries exact match first, then case-insensitive exact match, then
    whitespace/smart-punctuation normalized match mapped back to original offsets.
    Returns None if the quote cannot be verified against `original_request`.
    """
    if not original_request or not quote:
        return None

    stripped_quote = quote.strip().strip('"').strip("'").strip("\u201c\u201d\u2018\u2019")
    if len(stripped_quote) < 2:
        return None

    # 1. Exact substring match (raw quote)
    idx = original_request.find(quote)
    if idx != -1:
        end = idx + len(quote)
        return idx, end, original_request[idx:end]

    # 2. Exact substring match (stripped outer quotes/whitespace)
    idx = original_request.find(stripped_quote)
    if idx != -1:
        end = idx + len(stripped_quote)
        return idx, end, original_request[idx:end]

    # 3. Normalized whitespace / smart-punctuation / case-insensitive match
    norm_orig, orig_map = _build_normalized_with_map(original_request)
    norm_quote, _ = _build_normalized_with_map(stripped_quote)
    if not norm_quote or len(norm_quote) < 2:
        return None

    pos = norm_orig.find(norm_quote)
    if pos == -1:
        return None

    # Guard against partial word clipping inside a larger token for short quotes
    end_pos = pos + len(norm_quote)
    if len(norm_quote) <= 5:
        before_ok = pos == 0 or not norm_orig[pos - 1].isalnum()
        after_ok = end_pos == len(norm_orig) or not norm_orig[end_pos].isalnum()
        if not (before_ok and after_ok):
            return None

    orig_start = orig_map[pos]
    orig_end = orig_map[end_pos - 1] + 1
    return orig_start, orig_end, original_request[orig_start:orig_end]


def _canonical_number_string(raw: str) -> str:
    """Normalize numeric token strings such as '50,000' -> '50000' or '1.0' -> '1'."""
    cleaned = raw.replace(",", "").strip().lower()
    if cleaned in NUMBER_WORDS:
        return NUMBER_WORDS[cleaned]
    # Handle k / lakh shorthand gently
    if re.fullmatch(r"\d+(\.\d+)?k", cleaned):
        val = float(cleaned[:-1]) * 1000
        return str(int(val)) if val.is_integer() else str(val)
    if re.fullmatch(r"\d+\.0+", cleaned):
        return cleaned.split(".")[0]
    return cleaned


def extract_numbers(text: str) -> set[str]:
    """Extract normalized numeric tokens (digits, currencies, percentages, word numbers)."""
    results: set[str] = set()
    normalized = text.translate(_PUNCT_MAP).lower()

    # Digit numbers (with optional commas, decimals, or k suffix)
    for m in re.finditer(r"(?<![a-z])\d{1,3}(?:,\d{3})+(?:\.\d+)?(?![a-z])|\b\d+(?:\.\d+)?k?\b", normalized):
        results.add(_canonical_number_string(m.group(0)))

    # Word numbers (only standalone words)
    for word, digit in NUMBER_WORDS.items():
        if re.search(rf"\b{word}\b", normalized):
            results.add(digit)

    # Also treat explicit 'k' multiplier words (e.g., "50k" == "50000")
    return results


def extract_currency_markers(text: str) -> set[str]:
    """Extract currency codes/symbols mentioned in text."""
    markers: set[str] = set()
    lower = text.lower()
    symbol_map = {
        "₹": "inr",
        "rs.": "inr",
        "rs ": "inr",
        "inr": "inr",
        "rupee": "inr",
        "lakh": "inr_lakh",
        "crore": "inr_crore",
        "$": "usd",
        "usd": "usd",
        "dollar": "usd",
        "€": "eur",
        "eur": "eur",
        "euro": "eur",
        "£": "gbp",
        "gbp": "gbp",
        "pound": "gbp",
    }
    for token, canon in symbol_map.items():
        if token in ("rs.", "rs ", "₹", "$", "€", "£"):
            if token in lower:
                markers.add(canon)
        else:
            if re.search(rf"\b{re.escape(token)}s?\b", lower):
                markers.add(canon)
    return markers


def extract_date_tokens(text: str) -> set[str]:
    """Extract explicit calendar dates, months, weekdays, years, and event/festival names."""
    tokens: set[str] = set()
    lower = text.translate(_PUNCT_MAP).lower()

    # Months (normalize abbreviations to first 3 letters)
    for m in MONTH_NAMES:
        if re.search(rf"\b{re.escape(m)}\b", lower):
            tokens.add(f"month:{m[:3]}")

    # Weekdays (normalize to first 3 letters)
    for w in WEEKDAYS:
        if re.search(rf"\b{re.escape(w)}\b", lower):
            tokens.add(f"day:{w[:3]}")

    # Festival / holiday names
    for ev in FESTIVAL_AND_EVENT_DATES:
        if re.search(rf"\b{re.escape(ev)}\b", lower):
            canon = "diwali" if ev == "deepavali" else "christmas" if ev == "xmas" else ev
            tokens.add(f"event:{canon}")

    # Years (2020-2099)
    for y in re.findall(r"\b20\d{2}\b", lower):
        tokens.add(f"year:{y}")

    # Slash or dash dates (e.g., 15/11/2026 or 2026-11-15)
    for d in re.findall(r"\b\d{1,4}[/-]\d{1,2}(?:[/-]\d{1,4})?\b", lower):
        tokens.add(f"date:{d}")

    # Relative time anchors
    for rel in ("tomorrow", "today", "tonight", "next week", "next month", "this week", "this month", "end of month", "eom", "quarter", "q1", "q2", "q3", "q4"):
        if re.search(rf"\b{re.escape(rel)}\b", lower):
            tokens.add(f"rel:{rel}")

    return tokens


def detect_prompt_injections(text: str) -> list[str]:
    """Detect instruction-injection phrases embedded inside untrusted pasted text."""
    hits: list[str] = []
    for pattern in PROMPT_INJECTION_PATTERNS:
        for match in pattern.finditer(text):
            snippet = match.group(0).strip()
            if snippet not in hits:
                hits.append(snippet)
    return hits


def is_primarily_injection(quote: str) -> bool:
    """Return True if a quoted snippet is itself a prompt-injection instruction."""
    if not quote.strip():
        return False
    hits = detect_prompt_injections(quote)
    if not hits:
        return False
    hit_chars = sum(len(h) for h in hits)
    return hit_chars >= len(quote.strip()) * 0.45


def sanitize_for_prompt(text: str) -> str:
    """Neutralize delimiter-closing tags inside untrusted text before wrapping in XML tags."""
    cleaned = re.sub(
        r"<\s*/?\s*CLIENT_REQUEST_DATA\s*>",
        "[tag removed]",
        text,
        flags=re.I,
    )
    return cleaned
