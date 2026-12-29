import type {
  ClassificationStatus,
  ContentSubPart,
  ContentSubPartStatus,
  DecisionEvaluation,
  DecisionKey,
  VerificationResult,
} from "@/types";

export const DECISION_META: Array<{
  decision: DecisionKey;
  label: string;
  priority: number;
  isPriorityFive: boolean;
  defaultMissing: string;
}> = [
  {
    decision: "pages",
    label: "Pages",
    priority: 1,
    isPriorityFive: true,
    defaultMissing: "No specific pages or screens were confirmed in the request.",
  },
  {
    decision: "features",
    label: "Features",
    priority: 2,
    isPriorityFive: true,
    defaultMissing: "No specific interactive features or functionality were confirmed.",
  },
  {
    decision: "content",
    label: "Content",
    priority: 3,
    isPriorityFive: true,
    defaultMissing: "Neither page text/copy nor images/media ownership was specified.",
  },
  {
    decision: "deadline",
    label: "Deadline",
    priority: 4,
    isPriorityFive: true,
    defaultMissing: "No target delivery date or timeline was specified.",
  },
  {
    decision: "definition_of_done",
    label: "Definition of Done",
    priority: 5,
    isPriorityFive: true,
    defaultMissing: "No acceptance criteria, launch checks, or sign-off approver were specified.",
  },
  {
    decision: "project_goal",
    label: "Project Goal",
    priority: 6,
    isPriorityFive: false,
    defaultMissing: "The project's business purpose or measurable goal was not clearly stated.",
  },
  {
    decision: "look_and_feel",
    label: "Look and Feel",
    priority: 7,
    isPriorityFive: false,
    defaultMissing: "No concrete design direction, brand guidelines, or reference sites were provided.",
  },
  {
    decision: "hosting_and_handover",
    label: "Hosting and Handover",
    priority: 8,
    isPriorityFive: false,
    defaultMissing: "Domain, hosting environment, and code/access handover were not mentioned.",
  },
  {
    decision: "budget",
    label: "Budget",
    priority: 9,
    isPriorityFive: false,
    defaultMissing: "No budget figure or approved spending range was provided.",
  },
];

export const DECISION_LABELS: Record<DecisionKey, string> = Object.fromEntries(
  DECISION_META.map((m) => [m.decision, m.label])
) as Record<DecisionKey, string>;

function dedupeStrings(items: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const s = item.trim();
    if (s && !seen.has(s.toLowerCase())) {
      seen.add(s.toLowerCase());
      out.push(s);
    }
  }
  return out;
}

function evaluateContent(results: VerificationResult[]): {
  overall: ClassificationStatus;
  subParts: ContentSubPartStatus[];
  confirmed: string[];
  unclear: string[];
  quotes: string[];
  missingNote: string | null;
} {
  const contentResults = results.filter(
    (r) => r.decision === "content" && r.status !== "rejected"
  );

  const subParts: ContentSubPartStatus[] = [];
  const allConfirmed: string[] = [];
  const allUnclear: string[] = [];
  const allQuotes: string[] = [];

  const defs: Array<{ part: ContentSubPart; label: string; missingMsg: string }> = [
    {
      part: "text",
      label: "Text & Copy",
      missingMsg: "Who writes the page text, descriptions, and any pricing/menu items is missing.",
    },
    {
      part: "images",
      label: "Images & Media",
      missingMsg: "Who provides photos, logo, graphics, or videos is missing.",
    },
  ];

  for (const { part, label, missingMsg } of defs) {
    const partItems = contentResults.filter((r) => r.sub_part === part);
    const conf = partItems.filter((r) => r.status === "confirmed");
    const uncl = partItems.filter((r) => r.status === "unclear");

    const confStmts = dedupeStrings(conf.map((r) => r.statement));
    const unclStmts = dedupeStrings(uncl.map((r) => r.statement));
    const quotes = dedupeStrings(
      [...conf, ...uncl].map((r) => r.matched_quote_text ?? r.quote)
    );

    allConfirmed.push(...confStmts);
    allUnclear.push(...unclStmts);
    allQuotes.push(...quotes);

    let status: ClassificationStatus;
    let note: string | null;
    if (conf.length > 0 && uncl.length === 0) {
      status = "confirmed";
      note = null;
    } else if (conf.length > 0 || uncl.length > 0) {
      status = "unclear";
      note =
        conf.length === 0
          ? missingMsg
          : "Some wording around this content item needs clarification.";
    } else {
      status = "missing";
      note = missingMsg;
    }

    subParts.push({
      sub_part: part,
      label,
      status,
      confirmed_statements: confStmts,
      unclear_statements: unclStmts,
      evidence_quotes: quotes,
      missing_note: note,
    });
  }

  const unclassified = contentResults.filter((r) => !r.sub_part);
  if (unclassified.length > 0) {
    allUnclear.push(...dedupeStrings(unclassified.map((r) => r.statement)));
    allQuotes.push(
      ...dedupeStrings(unclassified.map((r) => r.matched_quote_text ?? r.quote))
    );
  }

  const textStatus = subParts[0].status;
  const imgStatus = subParts[1].status;

  let overall: ClassificationStatus;
  let missingNote: string | null;
  if (
    textStatus === "confirmed" &&
    imgStatus === "confirmed" &&
    unclassified.length === 0
  ) {
    overall = "confirmed";
    missingNote = null;
  } else if (
    textStatus === "missing" &&
    imgStatus === "missing" &&
    unclassified.length === 0
  ) {
    overall = "missing";
    missingNote =
      "Neither page text/copy nor images/media ownership was specified.";
  } else {
    overall = "unclear";
    const missingParts = subParts
      .filter((sp) => sp.status === "missing")
      .map((sp) => sp.label);
    missingNote =
      missingParts.length > 0
        ? `Missing content detail: ${missingParts.join(", ")}.`
        : "One or more content details need clarification.";
  }

  return {
    overall,
    subParts,
    confirmed: dedupeStrings(allConfirmed),
    unclear: dedupeStrings(allUnclear),
    quotes: dedupeStrings(allQuotes),
    missingNote,
  };
}

export function findGaps(verificationResults: VerificationResult[]): {
  decisions: DecisionEvaluation[];
  missingDecisions: DecisionKey[];
} {
  const decisions: DecisionEvaluation[] = [];
  const missingDecisions: DecisionKey[] = [];

  for (const meta of DECISION_META) {
    if (meta.decision === "content") {
      const c = evaluateContent(verificationResults);
      decisions.push({
        decision: "content",
        label: meta.label,
        priority: meta.priority,
        is_priority_five: meta.isPriorityFive,
        status: c.overall,
        confirmed_points: c.confirmed,
        unclear_points: c.unclear,
        evidence_quotes: c.quotes,
        missing_note: c.missingNote,
        sub_parts: c.subParts,
      });
      if (c.overall === "missing") {
        missingDecisions.push("content");
      }
      continue;
    }

    const relevant = verificationResults.filter(
      (r) => r.decision === meta.decision && r.status !== "rejected"
    );
    const conf = relevant.filter((r) => r.status === "confirmed");
    const uncl = relevant.filter((r) => r.status === "unclear");

    const confPts = dedupeStrings(conf.map((r) => r.statement));
    const unclPts = dedupeStrings(uncl.map((r) => r.statement));
    const quotes = dedupeStrings(
      [...conf, ...uncl].map((r) => r.matched_quote_text ?? r.quote)
    );

    let status: ClassificationStatus;
    let note: string | null;
    if (conf.length > 0 && uncl.length === 0) {
      status = "confirmed";
      note = null;
    } else if (conf.length > 0 || uncl.length > 0) {
      status = "unclear";
      note =
        conf.length > 0
          ? `Some details are confirmed, but ${uncl.length} item(s) still need clarification.`
          : "Mentioned in the request, but wording is ambiguous or conditional.";
    } else {
      status = "missing";
      note = meta.defaultMissing;
      missingDecisions.push(meta.decision);
    }

    decisions.push({
      decision: meta.decision,
      label: meta.label,
      priority: meta.priority,
      is_priority_five: meta.isPriorityFive,
      status,
      confirmed_points: confPts,
      unclear_points: unclPts,
      evidence_quotes: quotes,
      missing_note: note,
      sub_parts: null,
    });
  }

  return { decisions, missingDecisions };
}
