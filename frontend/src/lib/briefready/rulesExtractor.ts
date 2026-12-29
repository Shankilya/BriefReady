import type {
  AIExtractedPoint,
  ContentSubPart,
  DecisionKey,
} from "@/types";
import { detectPromptInjections } from "./textNormalizer";

const KNOWN_PAGES = [
  "Home", "About Us", "About", "Menu", "Contact Us", "Contact", "Services",
  "Products", "Shop", "Store", "Pricing", "FAQ", "FAQs", "Blog", "Gallery",
  "Portfolio", "Testimonials", "Reviews", "Careers", "Team", "Booking",
  "Checkout", "Cart", "Login", "Sign Up", "Dashboard", "Profile",
  "Privacy Policy", "Terms", "Catalog", "Catalogue", "Appointments",
  "Reservations", "Events", "Locations", "Location", "Case Studies",
  "Courses", "Doctors", "Rooms", "Properties",
];
const KNOWN_PAGES_LOWER = new Set(KNOWN_PAGES.map((p) => p.toLowerCase()));

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const FEATURE_PATTERNS: Array<[RegExp, string]> = [
  [/(?:customers?|users?|people|visitors?)?\s*(?:should|can|must|need to)?\s*(?:be able to\s+)?order(?:ing)?\s+(?:on|via|through)\s+whatsapp/gi, "WhatsApp ordering"],
  [/whatsapp\s+(?:ordering|order\s+button|integration|chat|widget|button|link)/gi, "WhatsApp integration"],
  [/online\s+(?:ordering|booking|reservations?|appointments?|payments?|checkout|store|shop)/gi, ""],
  [/payment\s+gateway(?:\s+(?:like|with|using)\s+(?:razorpay|stripe|paypal|upi))?|(?:razorpay|stripe|paypal|upi)\s+(?:payments?|integration|checkout)/gi, ""],
  [/contact\s+form/gi, "Contact form"],
  [/(?:booking|appointment|reservation|enquiry|inquiry|newsletter|signup|feedback|quote)\s+form/gi, ""],
  [/search(?:\s+and\s+filter(?:s|ing)?)?(?:\s+(?:bar|functionality|option))?/gi, ""],
  [/shopping\s+cart|add\s+to\s+cart/gi, "Shopping cart"],
  [/user\s+(?:login|accounts?|registration|authentication)|sign\s*(?:in|up)\s+and\s+login/gi, "User login / accounts"],
  [/admin\s+(?:panel|dashboard)|cms\s+to\s+(?:edit|manage|update)/gi, ""],
  [/google\s+maps?(?:\s+embed|\s+integration|\s+location)?/gi, "Google Maps integration"],
  [/social\s+media\s+links?|instagram\s+feed/gi, ""],
  [/email\s+(?:notifications?|alerts?|updates?)|sms\s+(?:notifications?|alerts?)/gi, ""],
  [/live\s+chat|chatbot/gi, ""],
  [/downloadable\s+(?:pdf|brochure|menu|catalogue|catalog)|pdf\s+(?:download|menu|invoice)/gi, ""],
  [/multi-?lingual|english\s+and\s+(?:hindi|marathi|spanish|french|tamil|gujarati)/gi, ""],
  [/dark\s+mode/gi, "Dark mode"],
  [/calendar\s+(?:booking|sync|integration)/gi, "Calendar integration"],
  [/table\s+booking|room\s+booking|class\s+booking/gi, ""],
  [/customer\s+reviews?|testimonials?\s+section/gi, ""],
  [/wishlist/gi, "Wishlist"],
  [/order\s+tracking/gi, "Order tracking"],
  [/coupons?|promo\s+codes?|discount\s+codes?/gi, "Coupons / discount codes"],
  [/inventory\s+management|stock\s+tracking/gi, "Inventory management"],
  [/google\s+analytics/gi, "Google Analytics"],
  [/seo\s+(?:friendly|setup|basic|optimization|optimisation)/gi, "SEO setup"],
  [/mobile\s+responsive|responsive\s+design|works?\s+(?:on|across)\s+(?:mobile|phones?)(?:\s+and\s+desktop)?/gi, "Mobile responsive layout"],
  [/newsletter\s+sign\s?up|email\s+subscription/gi, "Newsletter signup"],
  [/crm\s+integration|hubspot|salesforce|mailchimp/gi, ""],
  [/csv\s+export|export\s+to\s+(?:csv|excel|pdf)/gi, ""],
];

const DEADLINE_PATTERNS: RegExp[] = [
  /(?:need\s+it\s+|launch\s+|live\s+|go\s+live\s+|deliver(?:ed|y)?\s+|ready\s+)?(?:before|by|around|after|for)\s+(?:diwali|deepavali|christmas|xmas|new\s+year|eid|holi|navratri|dussehra|easter|thanksgiving|black\s+friday|independence\s+day|republic\s+day)(?:\s+if\s+possible|\s+maybe|\s+hopefully|\s+ideally)?/gi,
  /(?:by|before|on|deadline(?:\s+is)?|launch(?:\s+date)?(?:\s+is)?|due(?:\s+on)?|target(?:ing)?|live\s+by|ready\s+by|go\s+live(?:\s+on|\s+by)?)\s+(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*(?:\s+20\d{2})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+20\d{2})?|\d{1,4}[/-]\d{1,2}(?:[/-]\d{1,4})?|next\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|this\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|tomorrow|end\s+of\s+(?:this\s+|the\s+)?month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?:\s+(?:or|maybe|if\s+possible|hopefully|ideally|tentative(?:ly)?)[^.!?\n]{0,30})?/gi,
  /(?:in|within)\s+\d+\s+(?:days?|weeks?|months?|hours?)(?:\s+if\s+possible|\s+maybe|\s+roughly|\s+or\s+so)?/gi,
  /\b(?:as\s+soon\s+as\s+possible|asap|urgently?|quickly|soon|right\s+away|immediately|no\s+rush|flexible\s+timeline|rush\s+job|in\s+a\s+few\s+days)\b/gi,
  /(?:sometime\s+in|in|by|before)\s+(?:january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+20\d{2})?(?:\s+if\s+possible|\s+maybe)?/gi,
];

const IMAGE_CONTENT_PATTERNS: RegExp[] = [
  /(?:we|i|our\s+team|client)\s+(?:will|'ll)\s+(?:send|provide|share|give|supply|email|upload)\s+(?:all\s+|the\s+|our\s+)?(?:(?:page\s+|website\s+|all\s+)?(?:text|copy|written\s+content|descriptions?|content)\s+(?:and|&)\s+)?(?:(?:all|the|our|team|product|food|event|brand)\s+)*(?:photos?|photographs?|images?|pictures?|pics?|logo|videos?|branding\s+(?:files?|assets?)|graphics?|media)(?:\s+(?:and|&)\s+(?:logo|videos?|images?|photos?|pictures?|icons?))?/gi,
  /(?:photos?|photographs?|images?|pictures?|logo|videos?)\s+(?:will\s+be\s+(?:sent|provided|shared)(?:\s+later(?:\s+maybe)?)?|are\s+ready|to\s+be\s+provided|not\s+ready(?:\s+yet)?|maybe\s+later|needed|from\s+stock|stock\s+photos?)/gi,
  /(?:need|source|use)\s+(?:stock\s+)?(?:photos?|images?|pictures?|illustrations?|videos?)/gi,
  /(?:i\s+think\s+)?(?:we|i)\s+(?:already\s+)?have\s+(?:the\s+|our\s+)?(?:(?:all\s+|the\s+)?(?:text|copy|descriptions?|content)\s+(?:and|&)\s+)?(?:(?:our|the|all)\s+)?(?:logo|photos?|photographs?|images?|pictures?|videos?|brand\s+assets?)(?:\s+ready)?(?:\s+(?:and|&)\s+(?:photos?|images?|logo|brand\s+assets?|videos?))?/gi,
  /(?:we|i)\s+don'?t\s+have\s+(?:any\s+)?(?:photos?|images?|pictures?|logo|videos?)(?:\s+yet)?/gi,
];

const TEXT_CONTENT_PATTERNS: RegExp[] = [
  /(?:we|i|our\s+team|client)\s+(?:will|'ll)\s+(?:send|provide|share|write|give|supply|email)\s+(?:all\s+|the\s+|our\s+)?(?:page\s+|website\s+|site\s+)?(?:text|copy|written\s+content|content|descriptions?|product\s+descriptions?|menu\s+items?(?:\s+and\s+prices?)?|prices?|bios?|articles?|blog\s+posts?|faqs?|wording)(?:\s+(?:and|&)\s+(?:prices?|menu\s+items?|descriptions?|text|copy|project\s+descriptions?))?/gi,
  /(?:text|copy|copywriting|content|descriptions?|menu\s+items?|prices?)\s+(?:is\s+ready|are\s+ready|will\s+be\s+(?:sent|provided|shared)|not\s+ready(?:\s+yet)?|needed|tbd|to\s+be\s+written)/gi,
  /(?:you|developer|agency|writer)\s+(?:will|should|can|need(?:s)?\s+to)?\s*(?:write|draft|create|prepare)\s+(?:all\s+|the\s+)?(?:page\s+|website\s+)?(?:text|copy|content|descriptions?|articles?|blog\s+posts?)(?:\s+(?:and|&)\s+(?:descriptions?|prices?|copy|text))?/gi,
  /(?:we|i)\s+(?:already\s+)?have\s+(?:all\s+|the\s+|our\s+)?(?:text|copy|written\s+content|menu\s+items?|prices?|descriptions?|content)(?:\s+(?:and|&)\s+(?:prices?|descriptions?|project\s+descriptions?))?(?:\s+ready)?/gi,
  /(?:we|i)\s+don'?t\s+have\s+(?:the\s+|any\s+)?(?:text|copy|content|descriptions?|menu|prices?)(?:\s+yet)?/gi,
  /content\s+is\s+(?:not\s+ready|tbd|pending|ready)/gi,
];

const DOD_PATTERNS: RegExp[] = [
  /(?:done|complete|completed|finished|accepted|approved|sign(?:ed)?\s*off)\s+(?:when|once|if|means|after)[^.!?\n]{3,140}/gi,
  /(?:definition\s+of\s+done|acceptance\s+criteria|success\s+criteria|handover\s+checklist)\s*[:\-]?\s*[^.!?\n]{3,140}/gi,
  /(?:approved?|sign(?:ed)?\s*off)\s+by\s+[^.!?\n]{2,80}/gi,
  /(?:passes?|pass)\s+[^.!?\n]{2,60}(?:test|review|qa|audit|check|approval|lighthouse)[^.!?\n]{0,40}/gi,
  /works?\s+(?:properly\s+|correctly\s+)?on\s+(?:chrome|safari|firefox|mobile|desktop|ios|android)[^.!?\n]{0,60}(?:and|with)[^.!?\n]{0,60}/gi,
  /live\s+on\s+(?:our\s+)?(?:domain|production|server)[^.!?\n]{0,80}(?:after|and|with)[^.!?\n]{0,60}/gi,
];

const HOSTING_PATTERNS: RegExp[] = [
  /(?:we|i)\s+(?:already\s+)?have\s+(?:a\s+|our\s+)?(?:domain|hosting|godaddy|hostinger|namecheap|cloudflare|vercel|netlify|aws|wordpress|shopify|server)[^.!?\n]{0,70}/gi,
  /(?:we|i)\s+don'?t\s+have\s+(?:a\s+)?(?:domain|hosting)(?:\s+(?:or|and)\s+(?:domain|hosting))?(?:\s+yet)?/gi,
  /(?:deploy|host|hosted|launch)\s+(?:it\s+)?on\s+(?:vercel|netlify|aws|render|heroku|hostinger|godaddy|digitalocean|cloudflare|shopify|wordpress|our\s+server|cpanel|firebase|gcp|azure)[^.!?\n]{0,50}/gi,
  /(?:domain|hosting|ssl|github\s+repo(?:sitory)?|source\s+code(?:\s+handover)?|handover|cpanel|ftp\s+access)[^.!?\n]{0,60}/gi,
  /(?:transfer|hand\s*over|push)\s+(?:the\s+)?(?:code|repo(?:sitory)?|source|files?|admin\s+access)\s+to\s+(?:our|my)\s+[a-z0-9\s\-]{2,35}/gi,
];

const BUDGET_PATTERNS: RegExp[] = [
  /(?:budget|cost|price|fee|spend|max(?:imum)?(?:\s+budget)?|cap)(?:\s+is|\s+around|\s+roughly|\s+about|\s+of|:)?\s*(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*\d[\d,]*(?:\.\d+)?k?(?:\s*(?:-|to|–)\s*(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)?\s*\d[\d,]*(?:\.\d+)?k?)?(?:\s*(?:max|maximum|approx(?:imately)?|roughly|or\s+less|total|lakhs?|crores?))?/gi,
  /(?:budget|cost|price|fee|spend)(?:\s+is|\s+around|\s+roughly|\s+about|\s+of|:)?\s*\d[\d,]*(?:\.\d+)?\s*(?:k|lakhs?|crores?|inr|usd|eur|gbp|rupees|dollars)(?:\s*(?:-|to|–)\s*\d[\d,]*(?:\.\d+)?\s*(?:k|lakhs?|crores?|inr|usd|eur|gbp|rupees|dollars)?)?/gi,
  /(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*\d[\d,]*(?:\.\d+)?k?(?:\s*(?:-|to|–)\s*(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)?\s*\d[\d,]*(?:\.\d+)?k?)?\s*(?:budget|max|total|maximum|only|or\s+less)?/gi,
  /\b(?:reasonable|affordable|cheap|low|minimal|small|tight|flexible|negotiable|open)\s+budget\b|\bbudget\s+(?:is\s+)?(?:reasonable|affordable|tight|flexible|negotiable|tbd|not\s+decided|low|open|limited)\b|\b(?:reasonable|affordable|fair|competitive)\s+price\b|\bnot\s+too\s+expensive\b/gi,
];

const LOOK_AND_FEEL_PATTERNS: RegExp[] = [
  /(?:keep\s+it\s+|make\s+it\s+|please\s+keep\s+it\s+)(?:very\s+)?(?:simple|clean|modern|minimal|minimalist|sleek|professional|premium|fresh|aesthetic|attractive|user[- ]friendly|cool|nice|elegant|bold|colorful|colourful)(?:\s+(?:and|&)\s+(?:simple|clean|modern|minimal|professional|premium|fast|user[- ]friendly|aesthetic))?/gi,
  /\b(?:modern|clean|minimal|minimalist|sleek|professional|premium|simple|aesthetic|attractive|user[- ]friendly|elegant|polished|high-end|trendy|eye-catching|fresh|corporate|playful|luxury|vintage|rustic)\s+(?:and\s+(?:modern|clean|minimal|simple|professional|premium|fast|user[- ]friendly)\s+)?(?:website|site|web\s+app|app|design|look|ui|layout|style|theme|interface|landing\s+page)\b/gi,
  /(?:brand\s+colou?rs?|colou?r\s+palette|hex\s+code|primary\s+colou?r|font|typography)[^.!?\n]{0,60}/gi,
  /(?:reference|inspired\s+by|similar\s+to|like)\s+(?:https?:\/\/\S+|[a-z0-9][a-z0-9\-]+\.[a-z]{2,}|[A-Z][A-Za-z0-9]+)/gi,
  /#[0-9a-f]{3,6}\b/gi,
  /(?:follow|use)\s+(?:our\s+)?(?:brand\s+guidelines?|style\s+guide|figma\s+(?:design|file|mockups?))/gi,
];

const GOAL_PATTERNS: RegExp[] = [
  /(?:goal|objective|purpose|aim)\s+(?:is\s+|of\s+the\s+(?:site|website|app|project)\s+is\s+)?to\s+[^.!?\n]{4,120}/gi,
  /(?:to\s+help\s+us|so\s+(?:that\s+)?(?:we|customers?|users?)\s+can|designed\s+to|meant\s+to|in\s+order\s+to)\s+[^.!?\n]{4,110}/gi,
  /\b(?:website|site|web\s+app|landing\s+page|mobile\s+app|app|portal|platform|store|e-?commerce\s+(?:site|website|store))\s+for\s+(?:our|my|a|an|the)\s+[^.!?\n]{3,75}/gi,
  /\b(?:increase|boost|grow|generate|capture|convert|automate|streamline|sell|launch)\s+(?:online\s+)?(?:orders?|sales?|leads?|bookings?|customers?|traffic|conversions?|appointments?|products?|subscriptions?|awareness)[^.!?\n]{0,60}/gi,
];

function stripInjectionSentences(text: string): string {
  const hits = detectPromptInjections(text);
  if (hits.length === 0) return text;
  let cleaned = text;
  for (const h of hits) {
    cleaned = cleaned.replaceAll(h, " ".repeat(h.length));
  }
  return cleaned;
}

function trimEdgePunct(s: string): string {
  return s.replace(/^[\s,;:.\u2014-]+|[\s,;:.\u2014-]+$/g, "");
}

function addUnique(
  bucket: AIExtractedPoint[],
  seen: Set<string>,
  decision: DecisionKey,
  statement: string,
  quote: string,
  subPart: ContentSubPart | null = null,
  interpretation = ""
): void {
  const q = trimEdgePunct(quote);
  if (q.length < 2) return;
  const key = `${decision}::${subPart ?? ""}::${q.toLowerCase()}`;
  if (seen.has(key)) return;
  seen.add(key);
  bucket.push({
    decision,
    sub_part: subPart,
    statement: statement.trim(),
    quote: q,
    suggested_interpretation: interpretation.trim(),
  });
}

function extractPages(
  text: string,
  out: AIExtractedPoint[],
  seen: Set<string>
): void {
  const listRe =
    /\b((?:[A-Z][a-z]+(?:\s+[A-Za-z]+)?)(?:\s*,\s*[A-Z][a-z]+(?:\s+[A-Za-z]+)?)*(?:\s*(?:,|and|&)\s*[A-Z][a-z]+(?:\s+[A-Za-z]+)?)*)\s+pages?\b/g;

  let foundAny = false;
  for (const m of text.matchAll(listRe)) {
    const parts = m[1]
      .split(/,|\band\b|&/i)
      .map((p) => p.trim())
      .filter(Boolean);
    const valid = parts.filter((p) => KNOWN_PAGES_LOWER.has(p.toLowerCase()));
    if (valid.length > 0) {
      foundAny = true;
      for (const p of valid) {
        const pm = m[0].match(new RegExp(`\\b${escapeRegExp(p)}\\b`, "i"));
        if (pm) {
          addUnique(
            out,
            seen,
            "pages",
            `${pm[0]} page`,
            pm[0],
            null,
            `Include a dedicated ${pm[0]} page.`
          );
        }
      }
    }
  }

  for (const m of text.matchAll(
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*[-\s]?\s*(?:pages?|screens?)\b/gi
  )) {
    addUnique(
      out,
      seen,
      "pages",
      m[0].trim(),
      m[0].trim(),
      null,
      "Specific page/screen count mentioned; confirm exact page titles."
    );
    foundAny = true;
  }

  const colonRe = /\b(?:pages?|screens?|sections?)\s*[:\-]\s*([^.!?\n]{3,120})/gi;
  for (const m of text.matchAll(colonRe)) {
    const seg = m[1];
    for (const p of KNOWN_PAGES) {
      const pm = seg.match(new RegExp(`\\b${escapeRegExp(p)}\\b`, "i"));
      if (pm) {
        addUnique(
          out,
          seen,
          "pages",
          `${pm[0]} page`,
          pm[0],
          null,
          `Include a ${pm[0]} page.`
        );
        foundAny = true;
      }
    }
  }

  if (!foundAny) {
    for (const p of KNOWN_PAGES) {
      const pm = text.match(new RegExp(`\\b(${escapeRegExp(p)})\\s+page\\b`, "i"));
      if (pm) {
        addUnique(out, seen, "pages", `${pm[1]} page`, pm[0]);
      }
    }
  }
}

function matchPatterns(
  text: string,
  patterns: RegExp[],
  decision: DecisionKey,
  out: AIExtractedPoint[],
  seen: Set<string>,
  subPart: ContentSubPart | null = null,
  interpretation = ""
): void {
  const matchedSpans: Array<[number, number]> = [];
  for (const baseRe of patterns) {
    const re = new RegExp(baseRe.source, baseRe.flags);
    for (const m of text.matchAll(re)) {
      const s = m.index ?? 0;
      const e = s + m[0].length;
      if (matchedSpans.some(([ms, me]) => ms <= s && e <= me)) continue;
      const q = trimEdgePunct(m[0]);
      if (q.length < 2) continue;
      matchedSpans.push([s, e]);
      addUnique(
        out,
        seen,
        decision,
        q.charAt(0).toUpperCase() + q.slice(1),
        q,
        subPart,
        interpretation
      );
    }
  }
}

export function extractWithRules(originalRequest: string): AIExtractedPoint[] {
  const text = stripInjectionSentences(originalRequest);
  const out: AIExtractedPoint[] = [];
  const seen = new Set<string>();

  extractPages(text, out, seen);

  const matchedFeatSpans: Array<[number, number]> = [];
  for (const [baseRe, label] of FEATURE_PATTERNS) {
    const re = new RegExp(baseRe.source, baseRe.flags);
    for (const m of text.matchAll(re)) {
      const s = m.index ?? 0;
      const e = s + m[0].length;
      if (matchedFeatSpans.some(([ms, me]) => ms <= s && e <= me)) continue;
      matchedFeatSpans.push([s, e]);
      const q = trimEdgePunct(m[0]);
      const stmt = label || q.charAt(0).toUpperCase() + q.slice(1);
      addUnique(out, seen, "features", stmt, q, null, `Feature requested: ${stmt}.`);
    }
  }

  matchPatterns(
    text,
    IMAGE_CONTENT_PATTERNS,
    "content",
    out,
    seen,
    "images",
    "Visual media / photo ownership or requirement."
  );
  matchPatterns(
    text,
    TEXT_CONTENT_PATTERNS,
    "content",
    out,
    seen,
    "text",
    "Written text / copy / pricing ownership or requirement."
  );
  matchPatterns(text, DEADLINE_PATTERNS, "deadline", out, seen, null, "Timeline or launch target.");
  matchPatterns(text, DOD_PATTERNS, "definition_of_done", out, seen, null, "Completion or sign-off criterion.");
  matchPatterns(text, GOAL_PATTERNS, "project_goal", out, seen, null, "Project purpose or business context.");
  matchPatterns(
    text,
    LOOK_AND_FEEL_PATTERNS,
    "look_and_feel",
    out,
    seen,
    null,
    "Visual direction — confirm with reference sites or brand guide."
  );
  matchPatterns(
    text,
    HOSTING_PATTERNS,
    "hosting_and_handover",
    out,
    seen,
    null,
    "Domain, hosting, deployment, or source-code handover."
  );
  matchPatterns(text, BUDGET_PATTERNS, "budget", out, seen, null, "Budget figure, range, or constraint.");

  return out;
}
