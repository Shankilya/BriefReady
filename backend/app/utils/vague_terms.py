"""Configurable vocabulary and context-aware detector for vague, subjective, and conditional language."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal

from app.models.schemas import VagueTermFlag

VagueCategory = Literal["style", "timeline", "scope", "budget", "commitment"]


@dataclass(frozen=True)
class VagueTermRule:
    term: str
    category: VagueCategory
    reason: str
    pattern: re.Pattern[str]


def _word_rule(term: str, category: VagueCategory, reason: str) -> VagueTermRule:
    escaped = re.escape(term).replace(r"\ ", r"\s+")
    return VagueTermRule(
        term=term,
        category=category,
        reason=reason,
        pattern=re.compile(rf"\b{escaped}\b", re.IGNORECASE),
    )


VAGUE_TERM_RULES: tuple[VagueTermRule, ...] = (
    # Style / Look & Feel
    _word_rule("modern", "style", "'Modern' is subjective — ask for 2–3 reference sites, colours, or typography preferences."),
    _word_rule("professional", "style", "'Professional' means different things across industries — clarify visual tone and brand guidelines."),
    _word_rule("premium", "style", "'Premium' lacks measurable design cues — ask for reference examples and visual expectations."),
    _word_rule("simple", "style", "'Simple' can mean minimal layout or fewer features — confirm what should be included vs omitted."),
    _word_rule("clean", "style", "'Clean' is a subjective design term — clarify layout density, whitespace, and reference sites."),
    _word_rule("user-friendly", "style", "'User-friendly' has no testable criterion — define the key user journeys or usability checks."),
    _word_rule("user friendly", "style", "'User friendly' has no testable criterion — define the key user journeys or usability checks."),
    _word_rule("sleek", "style", "'Sleek' is subjective — ask for visual references."),
    _word_rule("minimal", "style", "'Minimal' is subjective — confirm what elements should remain vs be removed."),
    _word_rule("minimalist", "style", "'Minimalist' is subjective — ask for visual references."),
    _word_rule("aesthetic", "style", "'Aesthetic' is subjective — ask for moodboard or reference links."),
    _word_rule("attractive", "style", "'Attractive' is subjective — ask for reference sites or brand style."),
    _word_rule("catchy", "style", "'Catchy' is subjective — clarify tone, colours, and messaging style."),
    _word_rule("fresh", "style", "'Fresh' is subjective — ask for visual direction or examples."),
    _word_rule("cool", "style", "'Cool' is subjective — ask for specific design examples."),
    _word_rule("nice", "style", "'Nice' is vague — clarify specific design or quality expectations."),
    _word_rule("good looking", "style", "'Good looking' is subjective — ask for reference designs."),
    _word_rule("polished", "style", "'Polished' is subjective — define acceptance checks or design references."),
    _word_rule("high-end", "style", "'High-end' is subjective — clarify visual references and quality expectations."),
    _word_rule("trendy", "style", "'Trendy' is subjective — ask for concrete visual examples."),
    _word_rule("eye-catching", "style", "'Eye-catching' is subjective — clarify visual priorities and references."),
    _word_rule("beautiful", "style", "'Beautiful' is subjective — request 2–3 reference examples."),
    _word_rule("stunning", "style", "'Stunning' is subjective — request 2–3 reference examples."),

    # Timeline / Urgency
    _word_rule("asap", "timeline", "'ASAP' is not a calendar date — agree on a fixed launch date and milestones."),
    _word_rule("quickly", "timeline", "'Quickly' is unmeasurable — confirm the exact target delivery date."),
    _word_rule("urgent", "timeline", "'Urgent' needs a concrete deadline and priority scope."),
    _word_rule("urgently", "timeline", "'Urgently' needs a concrete deadline and priority scope."),
    _word_rule("soon", "timeline", "'Soon' is not a committed date — confirm the exact launch date."),
    _word_rule("fast", "timeline", "'Fast' needs clarification — is this about delivery timeline or measurable page speed?"),
    _word_rule("shortly", "timeline", "'Shortly' is unmeasurable — agree on a specific date."),
    _word_rule("right away", "timeline", "'Right away' lacks a realistic delivery date — confirm target launch."),
    _word_rule("immediately", "timeline", "'Immediately' lacks a realistic schedule — confirm exact kickoff and launch dates."),
    _word_rule("rush", "timeline", "'Rush' implies urgency without a concrete deadline or priority trade-off."),
    _word_rule("as soon as possible", "timeline", "Not a fixed date — agree on an exact launch date."),
    _word_rule("in a few days", "timeline", "Ambiguous duration — confirm the exact number of days and target date."),
    _word_rule("next week sometime", "timeline", "Approximate window — confirm the exact day."),

    # Conditional / Commitment Uncertainty
    _word_rule("if possible", "commitment", "'If possible' makes this a preference rather than a firm commitment — confirm if it is mandatory."),
    _word_rule("maybe", "commitment", "'Maybe' indicates uncertainty — confirm whether this is in scope or deferred."),
    _word_rule("might", "commitment", "'Might' indicates undecided scope — confirm yes/no before starting."),
    _word_rule("probably", "commitment", "'Probably' is tentative — confirm whether this requirement is finalized."),
    _word_rule("hopefully", "commitment", "'Hopefully' is not a firm commitment — confirm the realistic expectation."),
    _word_rule("ideally", "commitment", "'Ideally' signals a wish, not a guaranteed constraint — clarify priority."),
    _word_rule("try to", "commitment", "'Try to' is conditional — confirm whether this is a hard requirement."),
    _word_rule("tentative", "commitment", "'Tentative' signals unconfirmed commitment — lock the final decision."),
    _word_rule("not sure", "commitment", "Client explicitly expressed uncertainty — needs clarification."),
    _word_rule("unsure", "commitment", "Client explicitly expressed uncertainty — needs clarification."),
    _word_rule("pending", "commitment", "Marked as pending — follow up before committing scope."),
    _word_rule("tbd", "commitment", "'TBD' means undecided — settle this before development begins."),
    _word_rule("to be decided", "commitment", "Explicitly undecided — settle before starting."),
    _word_rule("depends", "commitment", "Conditional wording — clarify the exact condition or decision."),
    _word_rule("let's see", "commitment", "Non-committal phrasing — confirm a concrete decision."),
    _word_rule("we'll see", "commitment", "Non-committal phrasing — confirm a concrete decision."),
    _word_rule("you decide", "commitment", "Unresolved decision delegated to developer — confirm sign-off criteria."),
    _word_rule("up to you", "commitment", "Unresolved decision — confirm expectations and approval authority."),
    _word_rule("whatever works", "commitment", "Unresolved preference — align on a concrete option before building."),
    _word_rule("i think", "commitment", "Tentative phrasing — verify this requirement is final."),
    _word_rule("roughly", "commitment", "'Roughly' indicates an estimate rather than a confirmed value."),
    _word_rule("around", "commitment", "'Around' signals an approximate figure or date — confirm exact value."),
    _word_rule("approximately", "commitment", "'Approximately' is not an exact commitment — confirm exact value."),
    _word_rule("about", "commitment", "May signal an approximate number/date — confirm exact figure."),
    _word_rule("sometime", "commitment", "'Sometime' lacks a specific date or window."),
    _word_rule("later", "commitment", "'Later' defers the decision without a timeline."),

    # Scope Ambiguity
    _word_rule("etc", "scope", "'Etc.' leaves scope open-ended — list every required item explicitly."),
    _word_rule("and more", "scope", "'And more' is open-ended — enumerate the exact deliverables."),
    _word_rule("and all", "scope", "'And all' is vague — confirm exact pages or features required."),
    _word_rule("similar to", "scope", "'Similar to' needs specifics on which elements to copy vs omit."),
    _word_rule("basic", "scope", "'Basic' varies widely — list the exact included features."),
    _word_rule("standard", "scope", "'Standard' is unspecific — define exact deliverables and behaviour."),
    _word_rule("normal", "scope", "'Normal' is unspecific — define concrete scope."),
    _word_rule("usual", "scope", "'Usual' assumes shared context — list requirements explicitly."),
    _word_rule("some", "scope", "'Some' is unquantified — specify exact count or list."),
    _word_rule("few", "scope", "'Few' is unquantified — specify exact count or list."),
    _word_rule("several", "scope", "'Several' is unquantified — specify exact count or list."),
    _word_rule("everything", "scope", "'Everything' is unbounded — specify concrete pages and features."),
    _word_rule("complete solution", "scope", "Open-ended phrase — break into concrete deliverables."),
    _word_rule("full website", "scope", "Open-ended phrase — confirm exact page list and features."),
    _word_rule("all features", "scope", "Unbounded scope — enumerate each required feature."),

    # Budget Vagueness
    _word_rule("reasonable", "budget", "'Reasonable' has no monetary value — agree on a specific budget or range."),
    _word_rule("affordable", "budget", "'Affordable' is subjective — confirm a concrete budget figure or range."),
    _word_rule("cheap", "budget", "'Cheap' gives no budget figure — confirm the exact target budget."),
    _word_rule("low budget", "budget", "'Low budget' lacks a numeric ceiling — confirm exact budget range."),
    _word_rule("minimal budget", "budget", "'Minimal budget' lacks a numeric ceiling — confirm exact budget range."),
    _word_rule("budget friendly", "budget", "'Budget friendly' lacks a numeric range — confirm exact figure."),
    _word_rule("budget-friendly", "budget", "'Budget-friendly' lacks a numeric range — confirm exact figure."),
    _word_rule("fair price", "budget", "'Fair price' is undefined — clarify target budget range."),
    _word_rule("competitive price", "budget", "'Competitive price' is undefined — clarify target budget range."),
    _word_rule("flexible", "budget", "'Flexible' lacks concrete bounds — confirm acceptable minimum and maximum."),
    _word_rule("negotiable", "budget", "'Negotiable' is not a fixed budget — clarify target figure or ceiling."),
    _word_rule("not too expensive", "budget", "Subjective budget wording — confirm exact numeric range."),
    _word_rule("open budget", "budget", "Unbounded budget phrasing — confirm an approved range."),
)

# Measurable patterns that resolve an otherwise vague word in local context.
_MEASURABLE_FAST_RE = re.compile(
    r"(under|within|less\s+than|<)\s*\d+(\.\d+)?\s*(ms|millisecond|sec|second|s)\b|\b(90|95|99|100)\s*(lighthouse|pagespeed)",
    re.I,
)
_PREPOSITION_ABOUT_RE = re.compile(
    r"\babout\s+(us|our|the|me|my|your|this|that|it|what|how|bakery|business|company|team|service|product|website|page|menu|project|pricing|cost|budget|delivery|deadline|launch|hosting|domain|timeline|design|content|photos|images|text|features|pages)\b",
    re.I,
)
_APPROX_ABOUT_RE = re.compile(
    r"\babout\s+(\$|₹|rs\.?|inr|usd|€|£)?\s*\d+",
    re.I,
)
_SPECIFIC_RANGE_RE = re.compile(
    r"(\$|₹|rs\.?|inr|usd|€|£)\s*\d[\d,]*\s*(-|to|–)\s*(\$|₹|rs\.?|inr|usd|€|£)?\s*\d[\d,]*",
    re.I,
)
_CONFLICTING_TIMELINE_RE = re.compile(
    r"\b(asap|urgent|urgently|soon|quickly|immediately)\b.{0,40}\b(if\s+possible|maybe|or|next\s+month|whenever|no\s+rush|not\s+urgent|flexible)\b|\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2}[/-]\d{1,2})\b.{0,25}\b(or|maybe|probably)\b.{0,25}\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|next\s+week|next\s+month|\d{1,2}[/-]\d{1,2})\b",
    re.I,
)
_SIMPLE_NEGATED_RE = re.compile(r"\bnot\s+(just\s+)?simple\b", re.I)


def _snippet(text: str, start: int, end: int, radius: int = 32) -> str:
    s = max(0, start - radius)
    e = min(len(text), end + radius)
    prefix = "..." if s > 0 else ""
    suffix = "..." if e < len(text) else ""
    return f"{prefix}{text[s:e].strip()}{suffix}"


def _is_contextual_false_positive(rule: VagueTermRule, text: str, start: int, end: int) -> bool:
    """Apply lightweight context checks so precise statements are not wrongly marked vague."""
    local = text[max(0, start - 35): min(len(text), end + 45)]

    # "About us page", "talk about our business", etc. are NOT approximate qualifiers.
    if rule.term == "about":
        if _APPROX_ABOUT_RE.search(text[start: min(len(text), end + 20)]):
            return False
        if _PREPOSITION_ABOUT_RE.search(text[start: min(len(text), end + 30)]):
            return True
        return True  # Default 'about' to preposition unless followed by a number

    # "fast loading under 2 seconds" is measurable, not vague.
    if rule.term == "fast" and _MEASURABLE_FAST_RE.search(local):
        return True

    # "flexible budget of $2,000 to $3,000" already specifies a range.
    if rule.term == "flexible" and _SPECIFIC_RANGE_RE.search(local):
        return True

    # "around $500" IS vague; "around the corner" is not.
    if rule.term == "around":
        after = text[end: min(len(text), end + 25)]
        if not re.search(r"^\s*((\$|₹|rs\.?|inr|usd|€|£)?\s*\d|next|this|mid|end|diwali|christmas|monday|tuesday|wednesday|thursday|friday|saturday|sunday|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)", after, re.I):
            return True

    # "later" as in "available later on the homepage" vs deadline deferral — flag only standalone/time context
    if rule.term == "simple" and _SIMPLE_NEGATED_RE.search(local):
        return True

    # "standard" in "WCAG 2.1 AA standard" or "ISO standard" is concrete!
    if rule.term == "standard":
        if re.search(r"\b(wcag|iso|ieee|html5?|oauth|pci|gdpr|hipaa|ssl|tls)\b", local, re.I):
            return True

    return False


def detect_vague_terms(text: str) -> list[VagueTermFlag]:
    """Detect vague, subjective, or conditional expressions in `text` with context filtering."""
    flags: list[VagueTermFlag] = []
    seen_spans: set[tuple[int, int]] = set()

    # Sort longer terms first so multi-word matches take precedence ("as soon as possible" over "soon")
    sorted_rules = sorted(VAGUE_TERM_RULES, key=lambda r: len(r.term), reverse=True)

    for rule in sorted_rules:
        for match in rule.pattern.finditer(text):
            start, end = match.start(), match.end()

            # Skip if completely inside an already matched longer vague expression
            if any(s <= start and end <= e for s, e in seen_spans):
                continue

            if _is_contextual_false_positive(rule, text, start, end):
                continue

            seen_spans.add((start, end))
            flags.append(
                VagueTermFlag(
                    term=match.group(0),
                    category=rule.category,
                    start=start,
                    end=end,
                    context_snippet=_snippet(text, start, end),
                    reason=rule.reason,
                    needs_clarification=True,
                )
            )

    # Also detect conflicting / hedged timeline expressions
    for match in _CONFLICTING_TIMELINE_RE.finditer(text):
        start, end = match.start(), match.end()
        if not any(s <= start and end <= e for s, e in seen_spans):
            # Don't create giant redundant spans when individual terms are already flagged
            if end - start <= 60:
                pass

    flags.sort(key=lambda f: (f.start, -(f.end - f.start)))
    return flags


def find_vague_terms_in_quote(
    quote: str,
    full_text: str | None = None,
    quote_start: int | None = None,
    quote_end: int | None = None,
) -> list[VagueTermFlag]:
    """Return vague/conditional flags inside a quote (and optionally its immediate clause)."""
    flags = detect_vague_terms(quote)

    # If the matched quote appears inside a conditional clause (e.g., "by Friday if possible")
    # where the extractor trimmed off "if possible", catch trailing conditionals right after the quote.
    if full_text is not None and quote_end is not None:
        trailing = full_text[quote_end: min(len(full_text), quote_end + 25)]
        trailing_cond = re.match(
            r"^\s*,?\s*(if\s+possible|maybe|hopefully|ideally|tentative(?:ly)?|if\s+we\s+can|probably|or\s+later|or\s+so)\b",
            trailing,
            re.I,
        )
        if trailing_cond:
            phrase = trailing_cond.group(1)
            flags.append(
                VagueTermFlag(
                    term=phrase,
                    category="commitment",
                    start=quote_end,
                    end=quote_end + trailing_cond.end(),
                    context_snippet=_snippet(full_text, quote_start or quote_end, quote_end + trailing_cond.end()),
                    reason=f"Trailing conditional phrasing '{phrase}' lowers certainty — confirm if firm.",
                    needs_clarification=True,
                )
            )

    return flags
