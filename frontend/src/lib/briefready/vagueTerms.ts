import type { VagueTermFlag } from "@/types";

type VagueCategory = VagueTermFlag["category"];

interface VagueTermRule {
  term: string;
  category: VagueCategory;
  reason: string;
  pattern: RegExp;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function wordRule(term: string, category: VagueCategory, reason: string): VagueTermRule {
  const body = escapeRegExp(term).replace(/\\ /g, "\\s+");
  return {
    term,
    category,
    reason,
    pattern: new RegExp(`\\b${body}\\b`, "gi"),
  };
}

export const VAGUE_TERM_RULES: VagueTermRule[] = [
  // Style / Look & Feel
  wordRule("modern", "style", "'Modern' is subjective — ask for 2–3 reference sites, colours, or typography preferences."),
  wordRule("professional", "style", "'Professional' means different things across industries — clarify visual tone and brand guidelines."),
  wordRule("premium", "style", "'Premium' lacks measurable design cues — ask for reference examples and visual expectations."),
  wordRule("simple", "style", "'Simple' can mean minimal layout or fewer features — confirm what should be included vs omitted."),
  wordRule("clean", "style", "'Clean' is a subjective design term — clarify layout density, whitespace, and reference sites."),
  wordRule("user-friendly", "style", "'User-friendly' has no testable criterion — define the key user journeys or usability checks."),
  wordRule("user friendly", "style", "'User friendly' has no testable criterion — define the key user journeys or usability checks."),
  wordRule("sleek", "style", "'Sleek' is subjective — ask for visual references."),
  wordRule("minimal", "style", "'Minimal' is subjective — confirm what elements should remain vs be removed."),
  wordRule("minimalist", "style", "'Minimalist' is subjective — ask for visual references."),
  wordRule("aesthetic", "style", "'Aesthetic' is subjective — ask for moodboard or reference links."),
  wordRule("attractive", "style", "'Attractive' is subjective — ask for reference sites or brand style."),
  wordRule("catchy", "style", "'Catchy' is subjective — clarify tone, colours, and messaging style."),
  wordRule("fresh", "style", "'Fresh' is subjective — ask for visual direction or examples."),
  wordRule("cool", "style", "'Cool' is subjective — ask for specific design examples."),
  wordRule("nice", "style", "'Nice' is vague — clarify specific design or quality expectations."),
  wordRule("good looking", "style", "'Good looking' is subjective — ask for reference designs."),
  wordRule("polished", "style", "'Polished' is subjective — define acceptance checks or design references."),
  wordRule("high-end", "style", "'High-end' is subjective — clarify visual references and quality expectations."),
  wordRule("trendy", "style", "'Trendy' is subjective — ask for concrete visual examples."),
  wordRule("eye-catching", "style", "'Eye-catching' is subjective — clarify visual priorities and references."),
  wordRule("beautiful", "style", "'Beautiful' is subjective — request 2–3 reference examples."),
  wordRule("stunning", "style", "'Stunning' is subjective — request 2–3 reference examples."),

  // Timeline / Urgency
  wordRule("asap", "timeline", "'ASAP' is not a calendar date — agree on a fixed launch date and milestones."),
  wordRule("quickly", "timeline", "'Quickly' is unmeasurable — confirm the exact target delivery date."),
  wordRule("urgent", "timeline", "'Urgent' needs a concrete deadline and priority scope."),
  wordRule("urgently", "timeline", "'Urgently' needs a concrete deadline and priority scope."),
  wordRule("soon", "timeline", "'Soon' is not a committed date — confirm the exact launch date."),
  wordRule("fast", "timeline", "'Fast' needs clarification — is this about delivery timeline or measurable page speed?"),
  wordRule("shortly", "timeline", "'Shortly' is unmeasurable — agree on a specific date."),
  wordRule("right away", "timeline", "'Right away' lacks a realistic delivery date — confirm target launch."),
  wordRule("immediately", "timeline", "'Immediately' lacks a realistic schedule — confirm exact kickoff and launch dates."),
  wordRule("rush", "timeline", "'Rush' implies urgency without a concrete deadline or priority trade-off."),
  wordRule("as soon as possible", "timeline", "Not a fixed date — agree on an exact launch date."),
  wordRule("in a few days", "timeline", "Ambiguous duration — confirm the exact number of days and target date."),
  wordRule("next week sometime", "timeline", "Approximate window — confirm the exact day."),

  // Conditional / Commitment Uncertainty
  wordRule("if possible", "commitment", "'If possible' makes this a preference rather than a firm commitment — confirm if it is mandatory."),
  wordRule("maybe", "commitment", "'Maybe' indicates uncertainty — confirm whether this is in scope or deferred."),
  wordRule("might", "commitment", "'Might' indicates undecided scope — confirm yes/no before starting."),
  wordRule("probably", "commitment", "'Probably' is tentative — confirm whether this requirement is finalized."),
  wordRule("hopefully", "commitment", "'Hopefully' is not a firm commitment — confirm the realistic expectation."),
  wordRule("ideally", "commitment", "'Ideally' signals a wish, not a guaranteed constraint — clarify priority."),
  wordRule("try to", "commitment", "'Try to' is conditional — confirm whether this is a hard requirement."),
  wordRule("tentative", "commitment", "'Tentative' signals unconfirmed commitment — lock the final decision."),
  wordRule("not sure", "commitment", "Client explicitly expressed uncertainty — needs clarification."),
  wordRule("unsure", "commitment", "Client explicitly expressed uncertainty — needs clarification."),
  wordRule("pending", "commitment", "Marked as pending — follow up before committing scope."),
  wordRule("tbd", "commitment", "'TBD' means undecided — settle this before development begins."),
  wordRule("to be decided", "commitment", "Explicitly undecided — settle before starting."),
  wordRule("depends", "commitment", "Conditional wording — clarify the exact condition or decision."),
  wordRule("let's see", "commitment", "Non-committal phrasing — confirm a concrete decision."),
  wordRule("we'll see", "commitment", "Non-committal phrasing — confirm a concrete decision."),
  wordRule("you decide", "commitment", "Unresolved decision delegated to developer — confirm sign-off criteria."),
  wordRule("up to you", "commitment", "Unresolved decision — confirm expectations and approval authority."),
  wordRule("whatever works", "commitment", "Unresolved preference — align on a concrete option before building."),
  wordRule("i think", "commitment", "Tentative phrasing — verify this requirement is final."),
  wordRule("roughly", "commitment", "'Roughly' indicates an estimate rather than a confirmed value."),
  wordRule("around", "commitment", "'Around' signals an approximate figure or date — confirm exact value."),
  wordRule("approximately", "commitment", "'Approximately' is not an exact commitment — confirm exact value."),
  wordRule("about", "commitment", "May signal an approximate number/date — confirm exact figure."),
  wordRule("sometime", "commitment", "'Sometime' lacks a specific date or window."),
  wordRule("later", "commitment", "'Later' defers the decision without a timeline."),

  // Scope Ambiguity
  wordRule("etc", "scope", "'Etc.' leaves scope open-ended — list every required item explicitly."),
  wordRule("and more", "scope", "'And more' is open-ended — enumerate the exact deliverables."),
  wordRule("and all", "scope", "'And all' is vague — confirm exact pages or features required."),
  wordRule("similar to", "scope", "'Similar to' needs specifics on which elements to copy vs omit."),
  wordRule("basic", "scope", "'Basic' varies widely — list the exact included features."),
  wordRule("standard", "scope", "'Standard' is unspecific — define exact deliverables and behaviour."),
  wordRule("normal", "scope", "'Normal' is unspecific — define concrete scope."),
  wordRule("usual", "scope", "'Usual' assumes shared context — list requirements explicitly."),
  wordRule("some", "scope", "'Some' is unquantified — specify exact count or list."),
  wordRule("few", "scope", "'Few' is unquantified — specify exact count or list."),
  wordRule("several", "scope", "'Several' is unquantified — specify exact count or list."),
  wordRule("everything", "scope", "'Everything' is unbounded — specify concrete pages and features."),
  wordRule("complete solution", "scope", "Open-ended phrase — break into concrete deliverables."),
  wordRule("full website", "scope", "Open-ended phrase — confirm exact page list and features."),
  wordRule("all features", "scope", "Unbounded scope — enumerate each required feature."),

  // Budget Vagueness
  wordRule("reasonable", "budget", "'Reasonable' has no monetary value — agree on a specific budget or range."),
  wordRule("affordable", "budget", "'Affordable' is subjective — confirm a concrete budget figure or range."),
  wordRule("cheap", "budget", "'Cheap' gives no budget figure — confirm the exact target budget."),
  wordRule("low budget", "budget", "'Low budget' lacks a numeric ceiling — confirm exact budget range."),
  wordRule("minimal budget", "budget", "'Minimal budget' lacks a numeric ceiling — confirm exact budget range."),
  wordRule("budget friendly", "budget", "'Budget friendly' lacks a numeric range — confirm exact figure."),
  wordRule("budget-friendly", "budget", "'Budget-friendly' lacks a numeric range — confirm exact figure."),
  wordRule("fair price", "budget", "'Fair price' is undefined — clarify target budget range."),
  wordRule("competitive price", "budget", "'Competitive price' is undefined — clarify target budget range."),
  wordRule("flexible", "budget", "'Flexible' lacks concrete bounds — confirm acceptable minimum and maximum."),
  wordRule("negotiable", "budget", "'Negotiable' is not a fixed budget — clarify target figure or ceiling."),
  wordRule("not too expensive", "budget", "Subjective budget wording — confirm exact numeric range."),
  wordRule("open budget", "budget", "Unbounded budget phrasing — confirm an approved range."),
];

const SORTED_RULES = [...VAGUE_TERM_RULES].sort(
  (a, b) => b.term.length - a.term.length
);

const MEASURABLE_FAST_RE =
  /(under|within|less\s+than|<)\s*\d+(\.\d+)?\s*(ms|millisecond|sec|second|s)\b|\b(90|95|99|100)\s*(lighthouse|pagespeed)/i;
const APPROX_ABOUT_RE = /\babout\s+(\$|₹|rs\.?|inr|usd|€|£)?\s*\d+/i;
const SPECIFIC_RANGE_RE =
  /(\$|₹|rs\.?|inr|usd|€|£)\s*\d[\d,]*\s*(-|to|–)\s*(\$|₹|rs\.?|inr|usd|€|£)?\s*\d[\d,]*/i;
const SIMPLE_NEGATED_RE = /\bnot\s+(just\s+)?simple\b/i;

function makeSnippet(text: string, start: number, end: number, radius = 32): string {
  const s = Math.max(0, start - radius);
  const e = Math.min(text.length, end + radius);
  return `${s > 0 ? "..." : ""}${text.slice(s, e).trim()}${e < text.length ? "..." : ""}`;
}

function isContextualFalsePositive(
  rule: VagueTermRule,
  text: string,
  start: number,
  end: number
): boolean {
  const local = text.slice(Math.max(0, start - 35), Math.min(text.length, end + 45));

  if (rule.term === "about") {
    return !APPROX_ABOUT_RE.test(text.slice(start, Math.min(text.length, end + 20)));
  }

  if (rule.term === "fast" && MEASURABLE_FAST_RE.test(local)) {
    return true;
  }

  if (rule.term === "flexible" && SPECIFIC_RANGE_RE.test(local)) {
    return true;
  }

  if (rule.term === "around") {
    const after = text.slice(end, Math.min(text.length, end + 25));
    if (
      !/^\s*((\$|₹|rs\.?|inr|usd|€|£)?\s*\d|next|this|mid|end|diwali|christmas|monday|tuesday|wednesday|thursday|friday|saturday|sunday|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(
        after
      )
    ) {
      return true;
    }
  }

  if (rule.term === "simple" && SIMPLE_NEGATED_RE.test(local)) {
    return true;
  }

  if (rule.term === "standard") {
    if (/\b(wcag|iso|ieee|html5?|oauth|pci|gdpr|hipaa|ssl|tls)\b/i.test(local)) {
      return true;
    }
  }

  return false;
}

export function detectVagueTerms(text: string): VagueTermFlag[] {
  const flags: VagueTermFlag[] = [];
  const seenSpans: Array<[number, number]> = [];

  for (const rule of SORTED_RULES) {
    const re = new RegExp(rule.pattern.source, rule.pattern.flags);
    for (const match of text.matchAll(re)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;

      if (seenSpans.some(([s, e]) => s <= start && end <= e)) {
        continue;
      }

      if (isContextualFalsePositive(rule, text, start, end)) {
        continue;
      }

      seenSpans.push([start, end]);
      flags.push({
        term: match[0],
        category: rule.category,
        start,
        end,
        context_snippet: makeSnippet(text, start, end),
        reason: rule.reason,
        needs_clarification: true,
      });
    }
  }

  flags.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
  return flags;
}

export function findVagueTermsInQuote(
  quote: string,
  fullText?: string,
  quoteStart?: number,
  quoteEnd?: number
): VagueTermFlag[] {
  const flags = detectVagueTerms(quote);

  if (fullText !== undefined && quoteEnd !== undefined) {
    const trailing = fullText.slice(quoteEnd, Math.min(fullText.length, quoteEnd + 25));
    const trailingCond = trailing.match(
      /^\s*,?\s*(if\s+possible|maybe|hopefully|ideally|tentative(?:ly)?|if\s+we\s+can|probably|or\s+later|or\s+so)\b/i
    );
    if (trailingCond) {
      const phrase = trailingCond[1];
      flags.push({
        term: phrase,
        category: "commitment",
        start: quoteEnd,
        end: quoteEnd + trailingCond[0].length,
        context_snippet: makeSnippet(
          fullText,
          quoteStart ?? quoteEnd,
          quoteEnd + trailingCond[0].length
        ),
        reason: `Trailing conditional phrasing '${phrase}' lowers certainty — confirm if firm.`,
        needs_clarification: true,
      });
    }
  }

  return flags;
}
