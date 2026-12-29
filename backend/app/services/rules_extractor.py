"""Deterministic Rules-Only extractor.

Used automatically whenever Gemini is unavailable, disabled, rate-limited,
times out, or returns invalid JSON. Extracts ONLY explicit verbatim spans
from the client request and never fabricates missing details.
"""

from __future__ import annotations

import re

from app.models.schemas import AIExtractedPoint, ContentSubPart, DecisionKey
from app.utils.text_normalizer import detect_prompt_injections

# Common named website/app pages.
_KNOWN_PAGES = (
    "Home", "About Us", "About", "Menu", "Contact Us", "Contact", "Services",
    "Products", "Shop", "Store", "Pricing", "FAQ", "FAQs", "Blog", "Gallery",
    "Portfolio", "Testimonials", "Reviews", "Careers", "Team", "Booking",
    "Checkout", "Cart", "Login", "Sign Up", "Dashboard", "Profile",
    "Privacy Policy", "Terms", "Catalog", "Catalogue", "Appointments",
    "Reservations", "Events", "Locations", "Location", "Case Studies",
    "Courses", "Doctors", "Rooms", "Properties",
)

# Clear feature patterns -> (regex, statement template or callable)
_FEATURE_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"(?:customers?|users?|people|visitors?)?\s*(?:should|can|must|need to)?\s*(?:be able to\s+)?order(?:ing)?\s+(?:on|via|through)\s+whatsapp", re.I), "WhatsApp ordering"),
    (re.compile(r"whatsapp\s+(?:ordering|order\s+button|integration|chat|widget|button|link)", re.I), "WhatsApp integration"),
    (re.compile(r"online\s+(?:ordering|booking|reservations?|appointments?|payments?|checkout|store|shop)", re.I), ""),
    (re.compile(r"payment\s+gateway(?:\s+(?:like|with|using)\s+(?:razorpay|stripe|paypal|upi))?|(?:razorpay|stripe|paypal|upi)\s+(?:payments?|integration|checkout)", re.I), ""),
    (re.compile(r"contact\s+form", re.I), "Contact form"),
    (re.compile(r"(?:booking|appointment|reservation|enquiry|inquiry|newsletter|signup|feedback|quote)\s+form", re.I), ""),
    (re.compile(r"search(?:\s+and\s+filter(?:s|ing)?)?(?:\s+(?:bar|functionality|option))?", re.I), ""),
    (re.compile(r"shopping\s+cart|add\s+to\s+cart", re.I), "Shopping cart"),
    (re.compile(r"user\s+(?:login|accounts?|registration|authentication)|sign\s*(?:in|up)\s+and\s+login", re.I), "User login / accounts"),
    (re.compile(r"admin\s+(?:panel|dashboard)|cms\s+to\s+(?:edit|manage|update)", re.I), ""),
    (re.compile(r"google\s+maps?(?:\s+embed|\s+integration|\s+location)?", re.I), "Google Maps integration"),
    (re.compile(r"social\s+media\s+links?|instagram\s+feed", re.I), ""),
    (re.compile(r"email\s+(?:notifications?|alerts?|updates?)|sms\s+(?:notifications?|alerts?)", re.I), ""),
    (re.compile(r"live\s+chat|chatbot", re.I), ""),
    (re.compile(r"downloadable\s+(?:pdf|brochure|menu|catalogue|catalog)|pdf\s+(?:download|menu|invoice)", re.I), ""),
    (re.compile(r"multi-?lingual|english\s+and\s+(?:hindi|marathi|spanish|french|tamil|gujarati)", re.I), ""),
    (re.compile(r"dark\s+mode", re.I), "Dark mode"),
    (re.compile(r"calendar\s+(?:booking|sync|integration)", re.I), "Calendar integration"),
    (re.compile(r"table\s+booking|room\s+booking|class\s+booking", re.I), ""),
    (re.compile(r"customer\s+reviews?|testimonials?\s+section", re.I), ""),
    (re.compile(r"wishlist", re.I), "Wishlist"),
    (re.compile(r"order\s+tracking", re.I), "Order tracking"),
    (re.compile(r"coupons?|promo\s+codes?|discount\s+codes?", re.I), "Coupons / discount codes"),
    (re.compile(r"inventory\s+management|stock\s+tracking", re.I), "Inventory management"),
    (re.compile(r"google\s+analytics", re.I), "Google Analytics"),
    (re.compile(r"seo\s+(?:friendly|setup|basic|optimization|optimisation)", re.I), "SEO setup"),
    (re.compile(r"mobile\s+responsive|responsive\s+design|works?\s+(?:on|across)\s+(?:mobile|phones?)(?:\s+and\s+desktop)?", re.I), "Mobile responsive layout"),
    (re.compile(r"newsletter\s+sign\s?up|email\s+subscription", re.I), "Newsletter signup"),
    (re.compile(r"crm\s+integration|hubspot|salesforce|mailchimp", re.I), ""),
    (re.compile(r"csv\s+export|export\s+to\s+(?:csv|excel|pdf)", re.I), ""),
)

_DEADLINE_PATTERNS: tuple[re.Pattern[str], ...] = (
    # Specific conditional / festival deadlines
    re.compile(r"(?:need\s+it\s+|launch\s+|live\s+|go\s+live\s+|deliver(?:ed|y)?\s+|ready\s+)?(?:before|by|around|after|for)\s+(?:diwali|deepavali|christmas|xmas|new\s+year|eid|holi|navratri|dussehra|easter|thanksgiving|black\s+friday|independence\s+day|republic\s+day)(?:\s+if\s+possible|\s+maybe|\s+hopefully|\s+ideally)?", re.I),
    # Explicit dates like "by 15 November 2026", "by Nov 15", "before 2026-12-01", "by 15/11/2026"
    re.compile(r"(?:by|before|on|deadline(?:\s+is)?|launch(?:\s+date)?(?:\s+is)?|due(?:\s+on)?|target(?:ing)?|live\s+by|ready\s+by|go\s+live(?:\s+on|\s+by)?)\s+(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*(?:\s+20\d{2})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+20\d{2})?|\d{1,4}[/-]\d{1,2}(?:[/-]\d{1,4})?|next\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|this\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|tomorrow|end\s+of\s+(?:this\s+|the\s+)?month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?:\s+(?:or|maybe|if\s+possible|hopefully|ideally|tentative(?:ly)?)[^.!?\n]{0,30})?", re.I),
    # Duration deadlines like "in 2 weeks", "within 10 days", "within 3 months"
    re.compile(r"(?:in|within)\s+\d+\s+(?:days?|weeks?|months?|hours?)(?:\s+if\s+possible|\s+maybe|\s+roughly|\s+or\s+so)?", re.I),
    # Vague urgency words
    re.compile(r"\b(?:as\s+soon\s+as\s+possible|asap|urgently?|quickly|soon|right\s+away|immediately|no\s+rush|flexible\s+timeline|rush\s+job|in\s+a\s+few\s+days)\b", re.I),
    # Standalone month deadlines ("launch in March", "sometime in May")
    re.compile(r"(?:sometime\s+in|in|by|before)\s+(?:january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+20\d{2})?(?:\s+if\s+possible|\s+maybe)?", re.I),
)

_IMAGE_CONTENT_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"(?:we|i|our\s+team|client)\s+(?:will|'ll)\s+(?:send|provide|share|give|supply|email|upload)\s+(?:all\s+|the\s+|our\s+)?(?:(?:page\s+|website\s+|all\s+)?(?:text|copy|written\s+content|descriptions?|content)\s+(?:and|&)\s+)?(?:(?:all|the|our|team|product|food|event|brand)\s+)*(?:photos?|photographs?|images?|pictures?|pics?|logo|videos?|branding\s+(?:files?|assets?)|graphics?|media)(?:\s+(?:and|&)\s+(?:logo|videos?|images?|photos?|pictures?|icons?))?", re.I),
    re.compile(r"(?:photos?|photographs?|images?|pictures?|logo|videos?)\s+(?:will\s+be\s+(?:sent|provided|shared)(?:\s+later(?:\s+maybe)?)?|are\s+ready|to\s+be\s+provided|not\s+ready(?:\s+yet)?|maybe\s+later|needed|from\s+stock|stock\s+photos?)", re.I),
    re.compile(r"(?:need|source|use)\s+(?:stock\s+)?(?:photos?|images?|pictures?|illustrations?|videos?)", re.I),
    re.compile(r"(?:i\s+think\s+)?(?:we|i)\s+(?:already\s+)?have\s+(?:the\s+|our\s+)?(?:(?:all\s+|the\s+)?(?:text|copy|descriptions?|content)\s+(?:and|&)\s+)?(?:(?:our|the|all)\s+)?(?:logo|photos?|photographs?|images?|pictures?|videos?|brand\s+assets?)(?:\s+ready)?(?:\s+(?:and|&)\s+(?:photos?|images?|logo|brand\s+assets?|videos?))?", re.I),
    re.compile(r"(?:we|i)\s+don'?t\s+have\s+(?:any\s+)?(?:photos?|images?|pictures?|logo|videos?)(?:\s+yet)?", re.I),
)

_TEXT_CONTENT_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"(?:we|i|our\s+team|client)\s+(?:will|'ll)\s+(?:send|provide|share|write|give|supply|email)\s+(?:all\s+|the\s+|our\s+)?(?:page\s+|website\s+|site\s+)?(?:text|copy|written\s+content|content|descriptions?|product\s+descriptions?|menu\s+items?(?:\s+and\s+prices?)?|prices?|bios?|articles?|blog\s+posts?|faqs?|wording)(?:\s+(?:and|&)\s+(?:prices?|menu\s+items?|descriptions?|text|copy|project\s+descriptions?))?", re.I),
    re.compile(r"(?:text|copy|copywriting|content|descriptions?|menu\s+items?|prices?)\s+(?:is\s+ready|are\s+ready|will\s+be\s+(?:sent|provided|shared)|not\s+ready(?:\s+yet)?|needed|tbd|to\s+be\s+written)", re.I),
    re.compile(r"(?:you|developer|agency|writer)\s+(?:will|should|can|need(?:s)?\s+to)?\s*(?:write|draft|create|prepare)\s+(?:all\s+|the\s+)?(?:page\s+|website\s+)?(?:text|copy|content|descriptions?|articles?|blog\s+posts?)(?:\s+(?:and|&)\s+(?:descriptions?|prices?|copy|text))?", re.I),
    re.compile(r"(?:we|i)\s+(?:already\s+)?have\s+(?:all\s+|the\s+|our\s+)?(?:text|copy|written\s+content|menu\s+items?|prices?|descriptions?|content)(?:\s+(?:and|&)\s+(?:prices?|descriptions?|project\s+descriptions?))?(?:\s+ready)?", re.I),
    re.compile(r"(?:we|i)\s+don'?t\s+have\s+(?:the\s+|any\s+)?(?:text|copy|content|descriptions?|menu|prices?)(?:\s+yet)?", re.I),
    re.compile(r"content\s+is\s+(?:not\s+ready|tbd|pending|ready)", re.I),
)

_DOD_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"(?:done|complete|completed|finished|accepted|approved|sign(?:ed)?\s*off)\s+(?:when|once|if|means|after)[^.!?\n]{3,140}", re.I),
    re.compile(r"(?:definition\s+of\s+done|acceptance\s+criteria|success\s+criteria|handover\s+checklist)\s*[:\-]?\s*[^.!?\n]{3,140}", re.I),
    re.compile(r"(?:approved?|sign(?:ed)?\s*off)\s+by\s+[^.!?\n]{2,80}", re.I),
    re.compile(r"(?:passes?|pass)\s+[^.!?\n]{2,60}(?:test|review|qa|audit|check|approval|lighthouse)[^.!?\n]{0,40}", re.I),
    re.compile(r"works?\s+(?:properly\s+|correctly\s+)?on\s+(?:chrome|safari|firefox|mobile|desktop|ios|android)[^.!?\n]{0,60}(?:and|with)[^.!?\n]{0,60}", re.I),
    re.compile(r"live\s+on\s+(?:our\s+)?(?:domain|production|server)[^.!?\n]{0,80}(?:after|and|with)[^.!?\n]{0,60}", re.I),
)

_HOSTING_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"(?:we|i)\s+(?:already\s+)?have\s+(?:a\s+|our\s+)?(?:domain|hosting|godaddy|hostinger|namecheap|cloudflare|vercel|netlify|aws|wordpress|shopify|server)[^.!?\n]{0,70}", re.I),
    re.compile(r"(?:we|i)\s+don'?t\s+have\s+(?:a\s+)?(?:domain|hosting)(?:\s+(?:or|and)\s+(?:domain|hosting))?(?:\s+yet)?", re.I),
    re.compile(r"(?:deploy|host|hosted|launch)\s+(?:it\s+)?on\s+(?:vercel|netlify|aws|render|heroku|hostinger|godaddy|digitalocean|cloudflare|shopify|wordpress|our\s+server|cpanel|firebase|gcp|azure)[^.!?\n]{0,50}", re.I),
    re.compile(r"(?:domain|hosting|ssl|github\s+repo(?:sitory)?|source\s+code(?:\s+handover)?|handover|cpanel|ftp\s+access)[^.!?\n]{0,60}", re.I),
    re.compile(r"(?:transfer|hand\s*over|push)\s+(?:the\s+)?(?:code|repo(?:sitory)?|source|files?|admin\s+access)\s+to\s+(?:our|my)\s+[a-z0-9\s\-]{2,35}", re.I),
)

_BUDGET_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"(?:budget|cost|price|fee|spend|max(?:imum)?(?:\s+budget)?|cap)(?:\s+is|\s+around|\s+roughly|\s+about|\s+of|:)?\s*(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*\d[\d,]*(?:\.\d+)?k?(?:\s*(?:-|to|–)\s*(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)?\s*\d[\d,]*(?:\.\d+)?k?)?(?:\s*(?:max|maximum|approx(?:imately)?|roughly|or\s+less|total|lakhs?|crores?))?", re.I),
    re.compile(r"(?:budget|cost|price|fee|spend)(?:\s+is|\s+around|\s+roughly|\s+about|\s+of|:)?\s*\d[\d,]*(?:\.\d+)?\s*(?:k|lakhs?|crores?|inr|usd|eur|gbp|rupees|dollars)(?:\s*(?:-|to|–)\s*\d[\d,]*(?:\.\d+)?\s*(?:k|lakhs?|crores?|inr|usd|eur|gbp|rupees|dollars)?)?", re.I),
    re.compile(r"(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*\d[\d,]*(?:\.\d+)?k?(?:\s*(?:-|to|–)\s*(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)?\s*\d[\d,]*(?:\.\d+)?k?)?\s*(?:budget|max|total|maximum|only|or\s+less)?", re.I),
    re.compile(r"\b(?:reasonable|affordable|cheap|low|minimal|small|tight|flexible|negotiable|open)\s+budget\b|\bbudget\s+(?:is\s+)?(?:reasonable|affordable|tight|flexible|negotiable|tbd|not\s+decided|low|open|limited)\b|\b(?:reasonable|affordable|fair|competitive)\s+price\b|\bnot\s+too\s+expensive\b", re.I),
)

_LOOK_AND_FEEL_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"(?:keep\s+it\s+|make\s+it\s+|please\s+keep\s+it\s+)(?:very\s+)?(?:simple|clean|modern|minimal|minimalist|sleek|professional|premium|fresh|aesthetic|attractive|user[- ]friendly|cool|nice|elegant|bold|colorful|colourful)(?:\s+(?:and|&)\s+(?:simple|clean|modern|minimal|professional|premium|fast|user[- ]friendly|aesthetic))?", re.I),
    re.compile(r"\b(?:modern|clean|minimal|minimalist|sleek|professional|premium|simple|aesthetic|attractive|user[- ]friendly|elegant|polished|high-end|trendy|eye-catching|fresh|corporate|playful|luxury|vintage|rustic)\s+(?:and\s+(?:modern|clean|minimal|simple|professional|premium|fast|user[- ]friendly)\s+)?(?:website|site|web\s+app|app|design|look|ui|layout|style|theme|interface|landing\s+page)\b", re.I),
    re.compile(r"(?:brand\s+colou?rs?|colou?r\s+palette|hex\s+code|primary\s+colou?r|font|typography)[^.!?\n]{0,60}", re.I),
    re.compile(r"(?:reference|inspired\s+by|similar\s+to|like)\s+(?:https?://\S+|[a-z0-9][a-z0-9\-]+\.[a-z]{2,}|[A-Z][A-Za-z0-9]+)", re.I),
    re.compile(r"#[0-9a-f]{3,6}\b", re.I),
    re.compile(r"(?:follow|use)\s+(?:our\s+)?(?:brand\s+guidelines?|style\s+guide|figma\s+(?:design|file|mockups?))", re.I),
)

_GOAL_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"(?:goal|objective|purpose|aim)\s+(?:is\s+|of\s+the\s+(?:site|website|app|project)\s+is\s+)?to\s+[^.!?\n]{4,120}", re.I),
    re.compile(r"(?:to\s+help\s+us|so\s+(?:that\s+)?(?:we|customers?|users?)\s+can|designed\s+to|meant\s+to|in\s+order\s+to)\s+[^.!?\n]{4,110}", re.I),
    re.compile(r"\b(?:website|site|web\s+app|landing\s+page|mobile\s+app|app|portal|platform|store|e-?commerce\s+(?:site|website|store))\s+for\s+(?:our|my|a|an|the)\s+[^.!?\n]{3,75}", re.I),
    re.compile(r"\b(?:increase|boost|grow|generate|capture|convert|automate|streamline|sell|launch)\s+(?:online\s+)?(?:orders?|sales?|leads?|bookings?|customers?|traffic|conversions?|appointments?|products?|subscriptions?|awareness)[^.!?\n]{0,60}", re.I),
)


def _strip_injection_sentences(text: str) -> str:
    """Exclude lines/clauses that are pure prompt-injection attempts from rules extraction."""
    hits = detect_prompt_injections(text)
    if not hits:
        return text
    cleaned = text
    for h in hits:
        cleaned = cleaned.replace(h, " " * len(h))
    return cleaned


def _add_unique(
    bucket: list[AIExtractedPoint],
    seen: set[tuple[DecisionKey, ContentSubPart | None, str]],
    decision: DecisionKey,
    statement: str,
    quote: str,
    sub_part: ContentSubPart | None = None,
    interpretation: str = "",
) -> None:
    q = quote.strip(" ,;:.")
    if len(q) < 2:
        return
    # Verify exact casing/slice exists in original text before adding
    key = (decision, sub_part, q.lower())
    if key in seen:
        return
    seen.add(key)
    bucket.append(
        AIExtractedPoint(
            decision=decision,
            sub_part=sub_part,
            statement=statement.strip(),
            quote=q,
            suggested_interpretation=interpretation.strip(),
        )
    )


def _extract_pages(text: str, out: list[AIExtractedPoint], seen: set) -> None:
    # 1. Match explicit "X, Y and Z pages" lists first
    list_re = re.compile(
        r"\b((?:[A-Z][a-z]+(?:\s+[A-Za-z]+)?)(?:\s*,\s*[A-Z][a-z]+(?:\s+[A-Za-z]+)?)*(?:\s*(?:,|and|&)\s*[A-Z][a-z]+(?:\s+[A-Za-z]+)?)*)\s+pages?\b"
    )
    found_any = False
    for m in list_re.finditer(text):
        phrase = m.group(1)
        parts = [p.strip() for p in re.split(r",|\band\b|&", phrase) if p.strip()]
        valid_pages = [p for p in parts if p.lower() in {k.lower() for k in _KNOWN_PAGES}]
        if valid_pages:
            found_any = True
            for p in valid_pages:
                # Use the exact word occurrence inside the match so each page gets its own verifiable quote!
                p_match = re.search(rf"\b{re.escape(p)}\b", m.group(0), re.I)
                if p_match:
                    _add_unique(
                        out, seen, DecisionKey.PAGES,
                        f"{p_match.group(0)} page",
                        p_match.group(0),
                        interpretation=f"Include a dedicated {p_match.group(0)} page.",
                    )

    # 2. Match numeric page counts like "5 pages", "5-page website", "3 screens"
    for m in re.finditer(r"\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*[-\s]?\s*(?:pages?|screens?)\b", text, re.I):
        _add_unique(
            out, seen, DecisionKey.PAGES,
            m.group(0).strip(),
            m.group(0).strip(),
            interpretation="Specific page/screen count mentioned; confirm exact page titles.",
        )
        found_any = True

    # 3. Match individual known page names followed by "page" or inside a pages list ("Pages: Home, About, Contact")
    colon_list = re.compile(r"\b(?:pages?|screens?|sections?)\s*[:\-]\s*([^.!?\n]{3,120})", re.I)
    for m in colon_list.finditer(text):
        seg = m.group(1)
        for p in _KNOWN_PAGES:
            pm = re.search(rf"\b{re.escape(p)}\b", seg, re.I)
            if pm:
                _add_unique(
                    out, seen, DecisionKey.PAGES,
                    f"{pm.group(0)} page",
                    pm.group(0),
                    interpretation=f"Include a {pm.group(0)} page.",
                )
                found_any = True

    if not found_any:
        for p in _KNOWN_PAGES:
            pm = re.search(rf"\b({re.escape(p)})\s+page\b", text, re.I)
            if pm:
                _add_unique(
                    out, seen, DecisionKey.PAGES,
                    f"{pm.group(1)} page",
                    pm.group(0),
                )


def _match_patterns(
    text: str,
    patterns: tuple[re.Pattern[str], ...],
    decision: DecisionKey,
    out: list[AIExtractedPoint],
    seen: set,
    sub_part: ContentSubPart | None = None,
    interpretation: str = "",
) -> None:
    matched_spans: list[tuple[int, int]] = []
    for pat in patterns:
        for m in pat.finditer(text):
            s, e = m.start(), m.end()
            # Skip overlapping sub-matches already captured by an earlier stronger pattern
            if any(ms <= s and e <= me for ms, me in matched_spans):
                continue
            q = m.group(0).strip(" ,;:.")
            if len(q) < 2:
                continue
            matched_spans.append((s, e))
            _add_unique(
                out, seen, decision,
                q[:1].upper() + q[1:],
                q,
                sub_part=sub_part,
                interpretation=interpretation,
            )


def extract_with_rules(original_request: str) -> list[AIExtractedPoint]:
    """Extract verbatim candidate points deterministically without calling an LLM."""
    text = _strip_injection_sentences(original_request)
    out: list[AIExtractedPoint] = []
    seen: set[tuple[DecisionKey, ContentSubPart | None, str]] = set()

    # 1. Pages
    _extract_pages(text, out, seen)

    # 2. Features
    matched_feat_spans: list[tuple[int, int]] = []
    for pat, label in _FEATURE_PATTERNS:
        for m in pat.finditer(text):
            s, e = m.start(), m.end()
            if any(ms <= s and e <= me for ms, me in matched_feat_spans):
                continue
            matched_feat_spans.append((s, e))
            q = m.group(0).strip(" ,;:.")
            stmt = label if label else (q[:1].upper() + q[1:])
            _add_unique(
                out, seen, DecisionKey.FEATURES, stmt, q,
                interpretation=f"Feature requested: {stmt}.",
            )

    # 3. Content (split explicitly into images & text)
    _match_patterns(
        text, _IMAGE_CONTENT_PATTERNS, DecisionKey.CONTENT, out, seen,
        sub_part=ContentSubPart.IMAGES,
        interpretation="Visual media / photo ownership or requirement.",
    )
    _match_patterns(
        text, _TEXT_CONTENT_PATTERNS, DecisionKey.CONTENT, out, seen,
        sub_part=ContentSubPart.TEXT,
        interpretation="Written text / copy / pricing ownership or requirement.",
    )

    # 4. Deadline
    _match_patterns(
        text, _DEADLINE_PATTERNS, DecisionKey.DEADLINE, out, seen,
        interpretation="Timeline or launch target.",
    )

    # 5. Definition of Done
    _match_patterns(
        text, _DOD_PATTERNS, DecisionKey.DEFINITION_OF_DONE, out, seen,
        interpretation="Completion or sign-off criterion.",
    )

    # 6. Project Goal (and business context)
    _match_patterns(
        text, _GOAL_PATTERNS, DecisionKey.PROJECT_GOAL, out, seen,
        interpretation="Project purpose or business context.",
    )

    # 7. Look and Feel
    _match_patterns(
        text, _LOOK_AND_FEEL_PATTERNS, DecisionKey.LOOK_AND_FEEL, out, seen,
        interpretation="Visual direction — confirm with reference sites or brand guide.",
    )

    # 8. Hosting and Handover
    _match_patterns(
        text, _HOSTING_PATTERNS, DecisionKey.HOSTING_AND_HANDOVER, out, seen,
        interpretation="Domain, hosting, deployment, or source-code handover.",
    )

    # 9. Budget
    _match_patterns(
        text, _BUDGET_PATTERNS, DecisionKey.BUDGET, out, seen,
        interpretation="Budget figure, range, or constraint.",
    )

    return out
