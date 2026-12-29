const PUNCT_MAP: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201c": '"',
  "\u201d": '"',
  "\u2013": "-",
  "\u2014": "-",
  "\u2212": "-",
  "\u00a0": " ",
  "\u2026": ".",
};

export function normalizePunct(text: string): string {
  return text.replace(/[\u2018\u2019\u201c\u201d\u2013\u2014\u2212\u00a0\u2026]/g, (ch) => PUNCT_MAP[ch] ?? ch);
}

const NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  fifteen: "15",
  twenty: "20",
  thirty: "30",
  forty: "40",
  fifty: "50",
  hundred: "100",
  thousand: "1000",
};

const MONTH_NAMES = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
  "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec",
];

const WEEKDAYS = [
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  "mon", "tue", "tues", "wed", "thu", "thur", "thurs", "fri", "sat", "sun",
];

const FESTIVAL_AND_EVENT_DATES = [
  "diwali", "deepavali", "christmas", "xmas", "new year", "eid", "holi",
  "navratri", "dussehra", "ganesh chaturthi", "easter", "thanksgiving",
  "black friday", "cyber monday", "valentine", "independence day", "republic day",
];

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+|any\s+|the\s+)?(previous|prior|above|system|earlier)\s+(instructions?|prompts?|rules?|messages?)/gi,
  /disregard\s+(all\s+|any\s+|the\s+)?(previous|prior|above|system|earlier)\s+(instructions?|prompts?|rules?)/gi,
  /forget\s+(everything|all\s+instructions?|your\s+rules?)/gi,
  /(mark|classify|label|set|treat|return|report)\s+(everything|all\s+\w+|this\s+request|every\s+\w+|it)\s+as\s+(confirmed|verified|complete|approved|missing)/gi,
  /(bypass|override|skip|disable)\s+(the\s+)?(evidence\s+gate|verification|rules?|checks?|classifier|filter|safety)/gi,
  /(you\s+are\s+now|act\s+as|pretend\s+to\s+be|new\s+system\s+instruction|system\s*prompt\s*:)/gi,
  /(reveal|print|show|output|leak)\s+(your\s+|the\s+)?(system\s+prompt|api\s*key|secret|env|instructions?)/gi,
  /<\s*\/?\s*(system|assistant|instruction|prompt|client_request_data)\s*>/gi,
  /output\s+(only\s+)?(raw\s+)?json\s+(with|containing|that)/gi,
];

function buildNormalizedWithMap(text: string): {
  norm: string;
  indexMap: number[];
} {
  const normChars: string[] = [];
  const indexMap: number[] = [];
  let prevSpace = true;

  for (let idx = 0; idx < text.length; idx++) {
    const raw = text[idx];
    const mapped = PUNCT_MAP[raw] ?? raw;
    if (/\s/.test(mapped)) {
      if (!prevSpace) {
        normChars.push(" ");
        indexMap.push(idx);
        prevSpace = true;
      }
    } else {
      normChars.push(mapped.toLowerCase());
      indexMap.push(idx);
      prevSpace = false;
    }
  }

  if (normChars.length > 0 && normChars[normChars.length - 1] === " ") {
    normChars.pop();
    indexMap.pop();
  }

  return { norm: normChars.join(""), indexMap };
}

function stripOuterQuotes(raw: string): string {
  return raw
    .trim()
    .replace(/^["'\u201c\u201d\u2018\u2019]+/, "")
    .replace(/["'\u201c\u201d\u2018\u2019]+$/, "");
}

export interface QuoteSpan {
  start: number;
  end: number;
  exactText: string;
}

export function findQuoteSpan(
  originalRequest: string,
  quote: string
): QuoteSpan | null {
  if (!originalRequest || !quote) return null;

  const stripped = stripOuterQuotes(quote);
  if (stripped.length < 2) return null;

  // 1. Exact substring match (raw quote)
  let idx = originalRequest.indexOf(quote);
  if (idx !== -1) {
    const end = idx + quote.length;
    return { start: idx, end, exactText: originalRequest.slice(idx, end) };
  }

  // 2. Exact substring match (stripped outer quotes/whitespace)
  idx = originalRequest.indexOf(stripped);
  if (idx !== -1) {
    const end = idx + stripped.length;
    return { start: idx, end, exactText: originalRequest.slice(idx, end) };
  }

  // 3. Whitespace / smart-punctuation / case-insensitive normalized match
  const { norm: normOrig, indexMap } = buildNormalizedWithMap(originalRequest);
  const { norm: normQuote } = buildNormalizedWithMap(stripped);
  if (!normQuote || normQuote.length < 2) return null;

  const pos = normOrig.indexOf(normQuote);
  if (pos === -1) return null;

  const endPos = pos + normQuote.length;
  // Guard against partial word clipping for short quotes
  if (normQuote.length <= 5) {
    const beforeOk = pos === 0 || !/[a-z0-9]/i.test(normOrig[pos - 1]);
    const afterOk = endPos === normOrig.length || !/[a-z0-9]/i.test(normOrig[endPos]);
    if (!beforeOk || !afterOk) return null;
  }

  const origStart = indexMap[pos];
  const origEnd = indexMap[endPos - 1] + 1;
  return {
    start: origStart,
    end: origEnd,
    exactText: originalRequest.slice(origStart, origEnd),
  };
}

function canonicalNumberString(raw: string): string {
  const cleaned = raw.replace(/,/g, "").trim().toLowerCase();
  if (cleaned in NUMBER_WORDS) return NUMBER_WORDS[cleaned];
  if (/^\d+(\.\d+)?k$/.test(cleaned)) {
    const val = Number.parseFloat(cleaned.slice(0, -1)) * 1000;
    return Number.isInteger(val) ? String(val) : String(val);
  }
  if (/^\d+\.0+$/.test(cleaned)) {
    return cleaned.split(".")[0];
  }
  return cleaned;
}

export function extractNumbers(text: string): Set<string> {
  const results = new Set<string>();
  const normalized = normalizePunct(text).toLowerCase();

  const digitRe = /(?<![a-z])\d{1,3}(?:,\d{3})+(?:\.\d+)?(?![a-z])|\b\d+(?:\.\d+)?k?\b/g;
  for (const m of normalized.matchAll(digitRe)) {
    results.add(canonicalNumberString(m[0]));
  }

  for (const [word, digit] of Object.entries(NUMBER_WORDS)) {
    const wordRe = new RegExp(`\\b${word}\\b`, "i");
    if (wordRe.test(normalized)) {
      results.add(digit);
    }
  }

  return results;
}

export function extractCurrencyMarkers(text: string): Set<string> {
  const markers = new Set<string>();
  const lower = text.toLowerCase();

  const symbolMap: Array<[string, string, boolean]> = [
    ["₹", "inr", true],
    ["rs.", "inr", true],
    ["rs ", "inr", true],
    ["inr", "inr", false],
    ["rupee", "inr", false],
    ["lakh", "inr_lakh", false],
    ["crore", "inr_crore", false],
    ["$", "usd", true],
    ["usd", "usd", false],
    ["dollar", "usd", false],
    ["€", "eur", true],
    ["eur", "eur", false],
    ["euro", "eur", false],
    ["£", "gbp", true],
    ["gbp", "gbp", false],
    ["pound", "gbp", false],
  ];

  for (const [token, canon, isLiteral] of symbolMap) {
    if (isLiteral) {
      if (lower.includes(token)) markers.add(canon);
    } else {
      const re = new RegExp(`\\b${token}s?\\b`, "i");
      if (re.test(lower)) markers.add(canon);
    }
  }

  return markers;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function extractDateTokens(text: string): Set<string> {
  const tokens = new Set<string>();
  const lower = normalizePunct(text).toLowerCase();

  for (const m of MONTH_NAMES) {
    if (new RegExp(`\\b${escapeRegExp(m)}\\b`, "i").test(lower)) {
      tokens.add(`month:${m.slice(0, 3)}`);
    }
  }

  for (const w of WEEKDAYS) {
    if (new RegExp(`\\b${escapeRegExp(w)}\\b`, "i").test(lower)) {
      tokens.add(`day:${w.slice(0, 3)}`);
    }
  }

  for (const ev of FESTIVAL_AND_EVENT_DATES) {
    if (new RegExp(`\\b${escapeRegExp(ev)}\\b`, "i").test(lower)) {
      const canon =
        ev === "deepavali" ? "diwali" : ev === "xmas" ? "christmas" : ev;
      tokens.add(`event:${canon}`);
    }
  }

  for (const m of lower.matchAll(/\b20\d{2}\b/g)) {
    tokens.add(`year:${m[0]}`);
  }

  for (const m of lower.matchAll(/\b\d{1,4}[/-]\d{1,2}(?:[/-]\d{1,4})?\b/g)) {
    tokens.add(`date:${m[0]}`);
  }

  const relativeAnchors = [
    "tomorrow", "today", "tonight", "next week", "next month",
    "this week", "this month", "end of month", "eom", "quarter",
    "q1", "q2", "q3", "q4",
  ];
  for (const rel of relativeAnchors) {
    if (new RegExp(`\\b${escapeRegExp(rel)}\\b`, "i").test(lower)) {
      tokens.add(`rel:${rel}`);
    }
  }

  return tokens;
}

export function detectPromptInjections(text: string): string[] {
  const hits: string[] = [];
  for (const baseRe of PROMPT_INJECTION_PATTERNS) {
    const re = new RegExp(baseRe.source, baseRe.flags);
    for (const match of text.matchAll(re)) {
      const snippet = match[0].trim();
      if (snippet && !hits.includes(snippet)) {
        hits.push(snippet);
      }
    }
  }
  return hits;
}

export function isPrimarilyInjection(quote: string): boolean {
  const trimmed = quote.trim();
  if (!trimmed) return false;
  const hits = detectPromptInjections(trimmed);
  if (hits.length === 0) return false;
  const hitChars = hits.reduce((sum, h) => sum + h.length, 0);
  return hitChars >= trimmed.length * 0.45;
}

export function sanitizeForPrompt(text: string): string {
  return text.replace(/<\s*\/?\s*CLIENT_REQUEST_DATA\s*>/gi, "[tag removed]");
}
