import type {
  AIExtractedPoint,
  ContentSubPart,
  DecisionKey,
  PointVerificationStatus,
  VerificationResult,
} from "@/types";
import {
  extractCurrencyMarkers,
  extractDateTokens,
  extractNumbers,
  findQuoteSpan,
  isPrimarilyInjection,
} from "./textNormalizer";
import { findVagueTermsInQuote } from "./vagueTerms";

const SPECIFIC_CLAIM_TOKENS = [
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
  "storefront", "reviews", "location",
];

const CONDITIONAL_PATTERNS: RegExp[] = [
  /\bif\s+possible\b/i,
  /\bmaybe\b|\bmight\b|\bprobably\b|\bperhaps\b|\bhopefully\b|\bideally\b/i,
  /\btentative(?:ly)?\b|\btbd\b|\bto\s+be\s+(?:decided|confirmed)\b/i,
  /\bnot\s+(?:yet\s+)?sure\b|\bunsure\b|\bundecided\b|\bpending\b/i,
  /\bwe(?:'ll|\s+will)\s+(?:see|decide|confirm|check|let\s+you\s+know)\b/i,
  /\bdepends?\s+(?:on|upon)\b|\bsubject\s+to\b|\bunless\b/i,
  /\beither\b.{1,40}\bor\b/i,
  /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow)\s+or\s+/i,
  /\b(?:\$|₹|rs\.?)\s*\d[\d,]*\s+or\s+(?:\$|₹|rs\.?)\s*\d[\d,]*/i,
  /\bwe\s+haven't\s+decided\b|\bnot\s+final(?:ized)?\b|\bopen\s+to\s+suggestions?\b/i,
  /\b(could|would)\s+be\s+(nice|great|good|helpful)\b|\bnice\s+to\s+have\b/i,
];

const CONFLICT_PATTERNS: Array<[RegExp, string]> = [
  [
    /\b(asap|urgent|urgently|immediately|rush)\b.{0,50}\b(no\s+rush|not\s+urgent|whenever|next\s+month|flexible|if\s+possible)\b/i,
    "Conflicting urgency and flexibility wording in the same clause.",
  ],
  [
    /\b(fixed|strict|hard)\b.{0,30}\b(flexible|maybe|tentative|if\s+possible|around|roughly)\b/i,
    "Conflicting commitment terms (fixed vs tentative).",
  ],
];

const TEXT_CONTENT_RE =
  /\b(text|copy|copywriting|written|write|content\s+writing|articles?|blogs?|descriptions?|bios?|menu\s+items?|prices?|pricing\s+list|faqs?|captions?|translations?|headlines?|wording)\b/i;
const IMAGE_CONTENT_RE =
  /\b(photos?|photographs?|images?|pictures?|pics?|logo|icons?|illustrations?|graphics?|videos?|reels?|banner|headshots?|screenshots?|media|assets?|branding\s+files?)\b/i;

function inferContentSubPart(point: AIExtractedPoint): ContentSubPart | null {
  if (point.decision !== "content") return null;
  if (point.sub_part) return point.sub_part;
  const combined = `${point.quote} ${point.statement}`;
  const hasText = TEXT_CONTENT_RE.test(combined);
  const hasImg = IMAGE_CONTENT_RE.test(combined);
  if (hasImg && !hasText) return "images";
  if (hasText && !hasImg) return "text";
  if (IMAGE_CONTENT_RE.test(point.quote)) return "images";
  if (TEXT_CONTENT_RE.test(point.quote)) return "text";
  return null;
}

function checkNumbersAndDates(
  statement: string,
  quote: string
): { numbersOk: boolean; datesOk: boolean; unsupported: string[] } {
  const unsupported: string[] = [];

  const stmtNums = extractNumbers(statement);
  const quoteNums = extractNumbers(quote);
  let numbersOk = true;
  for (const num of Array.from(stmtNums).sort()) {
    if (!quoteNums.has(num)) {
      numbersOk = false;
      unsupported.push(`number:${num}`);
    }
  }

  const stmtCur = extractCurrencyMarkers(statement);
  const quoteCur = extractCurrencyMarkers(quote);
  for (const cur of Array.from(stmtCur).sort()) {
    if (!quoteCur.has(cur)) {
      numbersOk = false;
      unsupported.push(`currency:${cur}`);
    }
  }

  const stmtDates = extractDateTokens(statement);
  const quoteDates = extractDateTokens(quote);
  let datesOk = true;
  for (const dt of Array.from(stmtDates).sort()) {
    if (!quoteDates.has(dt)) {
      datesOk = false;
      unsupported.push(`date:${dt}`);
    }
  }

  return { numbersOk, datesOk, unsupported };
}

function checkUngroundedClaims(statement: string, quote: string): string[] {
  const stmtLower = statement.toLowerCase();
  const quoteLower = quote.toLowerCase();
  const ungrounded: string[] = [];
  const seen = new Set<string>();

  for (const token of SPECIFIC_CLAIM_TOKENS) {
    if (seen.has(token)) continue;
    const pat = new RegExp(`\\b${token}s?\\b`, "i");
    if (pat.test(stmtLower) && !pat.test(quoteLower)) {
      if (token === "logo" && /\bbrand(?:ing)?\b/i.test(quoteLower)) continue;
      if (token === "pricing" && /\bprices?\b/i.test(quoteLower)) continue;
      if (token === "map" && /\bmaps?\b|\blocation\b/i.test(quoteLower)) continue;
      if (token === "location" && /\baddress\b|\bin\s+[a-z]+\b/i.test(quoteLower)) continue;
      if (
        (token === "auth" || token === "authentication") &&
        /\blog\s?in\b|\bsign\s?(?:in|up)\b|\baccounts?\b/i.test(quoteLower)
      ) {
        continue;
      }
      if (token === "checkout" && /\border(?:ing)?\b|\bbuy\b|\bpay\b/i.test(quoteLower)) {
        if (/\bwhatsapp\b/i.test(quoteLower)) {
          ungrounded.push(`assumption:${token}`);
          seen.add(token);
        }
        continue;
      }
      if (
        token === "payment" &&
        /\bpay\b|\brazorpay\b|\bstripe\b|\bupi\b|\bpaypal\b/i.test(quoteLower)
      ) {
        continue;
      }
      ungrounded.push(`assumption:${token}`);
      seen.add(token);
    }
  }

  return ungrounded;
}

function hasConflictOrCondition(text: string): string[] {
  const reasons: string[] = [];
  for (const pat of CONDITIONAL_PATTERNS) {
    const m = text.match(pat);
    if (m) reasons.push(m[0]);
  }
  for (const [pat, msg] of CONFLICT_PATTERNS) {
    if (pat.test(text)) reasons.push(msg);
  }
  if (/\?\s*$/.test(text.trim())) {
    reasons.push("phrased as a question rather than a confirmed requirement");
  }
  return reasons;
}

function clauseExternalConditions(
  fullText: string,
  start: number,
  end: number,
  decision: DecisionKey
): string[] {
  const sentStart =
    Math.max(
      fullText.lastIndexOf(".", start),
      fullText.lastIndexOf("!", start),
      fullText.lastIndexOf("\n", start)
    ) + 1;
  const candidates = [
    fullText.indexOf(".", end),
    fullText.indexOf("!", end),
    fullText.indexOf("\n", end),
  ].filter((i) => i !== -1);
  const sentEnd = candidates.length > 0 ? Math.min(...candidates) : fullText.length;
  const clause = fullText.slice(sentStart, sentEnd).trim();

  if (
    decision === "deadline" ||
    decision === "budget" ||
    decision === "definition_of_done" ||
    decision === "look_and_feel"
  ) {
    return hasConflictOrCondition(clause);
  }
  return [];
}

export function verifyPoint(
  originalRequest: string,
  point: AIExtractedPoint,
  pointIndex: number,
  retried = false
): VerificationResult {
  const subPart = inferContentSubPart(point);
  const quote = point.quote.trim();
  const statement = point.statement.trim();

  // A. Reject prompt-injection snippets outright
  if (isPrimarilyInjection(quote)) {
    return {
      point_index: pointIndex,
      decision: point.decision,
      sub_part: subPart,
      statement,
      quote,
      suggested_interpretation: point.suggested_interpretation,
      quote_verified: false,
      quote_start: null,
      quote_end: null,
      matched_quote_text: null,
      numbers_verified: false,
      dates_verified: false,
      assumption_check_passed: false,
      prompt_injection_detected: true,
      has_vague_or_conditional_language: false,
      vague_terms_found: [],
      unsupported_tokens: [],
      rejection_reason:
        "Supporting quote is an embedded instruction/prompt-injection attempt, not a client requirement.",
      status: "rejected",
      evidence_note: "Rejected by Evidence Gate: embedded instruction ignored.",
      retried,
    };
  }

  // A. Exact / offset-preserving verbatim quote match
  const span = findQuoteSpan(originalRequest, quote);
  if (!span) {
    return {
      point_index: pointIndex,
      decision: point.decision,
      sub_part: subPart,
      statement,
      quote,
      suggested_interpretation: point.suggested_interpretation,
      quote_verified: false,
      quote_start: null,
      quote_end: null,
      matched_quote_text: null,
      numbers_verified: false,
      dates_verified: false,
      assumption_check_passed: false,
      prompt_injection_detected: false,
      has_vague_or_conditional_language: false,
      vague_terms_found: [],
      unsupported_tokens: [],
      rejection_reason:
        "Supporting quote was not found verbatim in the original request.",
      status: "rejected",
      evidence_note:
        "Rejected by Evidence Gate: quote does not match original request.",
      retried,
    };
  }

  // B. Numbers, currencies, and dates verification
  const { numbersOk, datesOk, unsupported } = checkNumbersAndDates(
    statement,
    span.exactText
  );

  // C. Ungrounded assumption check
  const ungrounded = checkUngroundedClaims(statement, span.exactText);
  const assumptionOk = ungrounded.length === 0;
  const allUnsupported = [...unsupported, ...ungrounded];

  if (!numbersOk || !datesOk || !assumptionOk) {
    const reasons: string[] = [];
    if (!numbersOk) reasons.push("numeric/currency detail not present in supporting quote");
    if (!datesOk) reasons.push("date/timeline detail not present in supporting quote");
    if (!assumptionOk) reasons.push("statement introduces ungrounded requirements absent from the quote");
    const joined = reasons.join("; ");
    return {
      point_index: pointIndex,
      decision: point.decision,
      sub_part: subPart,
      statement,
      quote,
      suggested_interpretation: point.suggested_interpretation,
      quote_verified: true,
      quote_start: span.start,
      quote_end: span.end,
      matched_quote_text: span.exactText,
      numbers_verified: numbersOk,
      dates_verified: datesOk,
      assumption_check_passed: assumptionOk,
      prompt_injection_detected: false,
      has_vague_or_conditional_language: false,
      vague_terms_found: [],
      unsupported_tokens: allUnsupported,
      rejection_reason: `${joined.charAt(0).toUpperCase()}${joined.slice(1)}.`,
      status: "rejected",
      evidence_note: `Rejected by Evidence Gate: ${joined} (${allUnsupported.join(", ")}).`,
      retried,
    };
  }

  // D. Vague, subjective, conditional, and conflicting language check
  const vagueFlags = findVagueTermsInQuote(
    span.exactText,
    originalRequest,
    span.start,
    span.end
  );
  const condReasons = hasConflictOrCondition(span.exactText);
  const extReasons = clauseExternalConditions(
    originalRequest,
    span.start,
    span.end,
    point.decision
  );

  const uncertainty: string[] = [];
  const pushUnique = (val: string) => {
    const low = val.toLowerCase();
    if (!uncertainty.some((u) => u.toLowerCase() === low)) {
      uncertainty.push(val);
    }
  };
  for (const vf of vagueFlags) pushUnique(vf.term);
  for (const r of [...condReasons, ...extReasons]) pushUnique(r);

  if (point.decision === "deadline") {
    const hasConcreteAnchor =
      extractDateTokens(span.exactText).size > 0 ||
      /\b\d+\s*(day|week|month|hour|hr)s?\b/i.test(span.exactText);
    if (!hasConcreteAnchor) {
      pushUnique("no concrete calendar date or duration");
    }
  }

  if (point.decision === "budget") {
    const hasNumericBudget =
      extractNumbers(span.exactText).size > 0 &&
      (extractCurrencyMarkers(span.exactText).size > 0 ||
        /\b(budget|cost|price|fee|pay|spend|k|lakh|crore)\b/i.test(span.exactText));
    if (!hasNumericBudget) {
      pushUnique("no concrete budget figure");
    }
  }

  const status: PointVerificationStatus =
    uncertainty.length > 0 ? "unclear" : "confirmed";

  return {
    point_index: pointIndex,
    decision: point.decision,
    sub_part: subPart,
    statement,
    quote,
    suggested_interpretation: point.suggested_interpretation,
    quote_verified: true,
    quote_start: span.start,
    quote_end: span.end,
    matched_quote_text: span.exactText,
    numbers_verified: true,
    dates_verified: true,
    assumption_check_passed: true,
    prompt_injection_detected: false,
    has_vague_or_conditional_language: uncertainty.length > 0,
    vague_terms_found: uncertainty,
    unsupported_tokens: [],
    rejection_reason: null,
    status,
    evidence_note:
      status === "unclear"
        ? `Quote verified, but needs clarification (${uncertainty.join(", ")}).`
        : "Verified verbatim quote with no unsupported claims or unresolved ambiguity.",
    retried,
  };
}

export function verifyAllPoints(
  originalRequest: string,
  points: AIExtractedPoint[],
  retried = false
): VerificationResult[] {
  const results: VerificationResult[] = [];
  const seen = new Set<string>();

  for (let idx = 0; idx < points.length; idx++) {
    const res = verifyPoint(originalRequest, points[idx], idx, retried);
    const dedupKey = `${res.decision}::${res.sub_part ?? ""}::${(
      res.matched_quote_text ?? res.quote
    )
      .trim()
      .toLowerCase()}`;

    if (res.status !== "rejected" && seen.has(dedupKey)) {
      continue;
    }
    if (res.status !== "rejected") {
      seen.add(dedupKey);
    }
    results.push(res);
  }

  return results;
}
