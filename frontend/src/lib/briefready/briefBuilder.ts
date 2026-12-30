import type {
  BriefField,
  ClassificationStatus,
  DecisionEvaluation,
  DecisionKey,
  DeliverableItem,
  HighlightSpan,
  StructuredBrief,
  VagueTermFlag,
  VerificationResult,
} from "@/types";
import { DECISION_LABELS } from "./gapFinder";

export const TO_BE_CONFIRMED = "To be confirmed";

function joinPoints(items: string[]): string {
  const cleaned = items
    .map((i) => i.trim().replace(/\.+$/, ""))
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned.join("; ") : TO_BE_CONFIRMED;
}

function fieldFromDecision(
  key: string,
  label: string,
  evaluation: DecisionEvaluation,
  allowPartialConfirmed = false
): BriefField {
  if (evaluation.status === "confirmed" && evaluation.confirmed_points.length > 0) {
    return {
      key,
      label,
      decision: evaluation.decision,
      status: "confirmed",
      value: joinPoints(evaluation.confirmed_points),
      supporting_quotes: evaluation.evidence_quotes,
      unclear_notes: [],
      is_edited: false,
      source: "client_confirmed",
    };
  }

  if (allowPartialConfirmed && evaluation.confirmed_points.length > 0) {
    return {
      key,
      label,
      decision: evaluation.decision,
      status: evaluation.status,
      value: joinPoints(evaluation.confirmed_points),
      supporting_quotes: evaluation.evidence_quotes,
      unclear_notes: evaluation.unclear_points,
      is_edited: false,
      source: "client_confirmed",
    };
  }

  return {
    key,
    label,
    decision: evaluation.decision,
    status: evaluation.status,
    value: TO_BE_CONFIRMED,
    supporting_quotes: evaluation.evidence_quotes,
    unclear_notes: evaluation.unclear_points,
    is_edited: false,
    source: "to_be_confirmed",
  };
}

function buildContentField(evaluation: DecisionEvaluation): BriefField {
  if (!evaluation.sub_parts) {
    return fieldFromDecision("content_requirements", "Content Requirements", evaluation);
  }

  const partsSummary: string[] = [];
  const unclearNotes: string[] = [];
  const quotes: string[] = [];

  let hasAnyConfirmed = false;
  let allConfirmed = true;

  for (const sp of evaluation.sub_parts) {
    quotes.push(...sp.evidence_quotes);
    if (sp.status === "confirmed" && sp.confirmed_statements.length > 0) {
      hasAnyConfirmed = true;
      partsSummary.push(`${sp.label}: ${sp.confirmed_statements.join("; ")}`);
    } else if (sp.status === "unclear") {
      allConfirmed = false;
      partsSummary.push(`${sp.label}: ${TO_BE_CONFIRMED}`);
      if (sp.unclear_statements.length > 0) {
        unclearNotes.push(`${sp.label}: ${sp.unclear_statements.join("; ")}`);
      }
      if (sp.missing_note) unclearNotes.push(sp.missing_note);
    } else {
      allConfirmed = false;
      partsSummary.push(`${sp.label}: ${TO_BE_CONFIRMED}`);
      if (sp.missing_note) unclearNotes.push(sp.missing_note);
    }
  }

  const status: ClassificationStatus =
    allConfirmed && hasAnyConfirmed
      ? "confirmed"
      : hasAnyConfirmed
        ? "unclear"
        : evaluation.status;

  const uniqueQuotes: string[] = [];
  const seenQ = new Set<string>();
  for (const q of quotes) {
    if (!seenQ.has(q.toLowerCase())) {
      seenQ.add(q.toLowerCase());
      uniqueQuotes.push(q);
    }
  }

  return {
    key: "content_requirements",
    label: "Content Requirements",
    decision: "content",
    status,
    value: hasAnyConfirmed ? partsSummary.join(" | ") : TO_BE_CONFIRMED,
    supporting_quotes: uniqueQuotes,
    unclear_notes: unclearNotes,
    is_edited: false,
    source: hasAnyConfirmed ? "client_confirmed" : "to_be_confirmed",
  };
}

export function buildBrief(
  decisions: DecisionEvaluation[],
  verificationResults: VerificationResult[]
): StructuredBrief {
  const byKey = new Map<DecisionKey, DecisionEvaluation>(
    decisions.map((d) => [d.decision, d])
  );

  const goalEval = byKey.get("project_goal")!;
  const pagesEval = byKey.get("pages")!;
  const featuresEval = byKey.get("features")!;
  const contentEval = byKey.get("content")!;
  const lookEval = byKey.get("look_and_feel")!;
  const deadlineEval = byKey.get("deadline")!;
  const dodEval = byKey.get("definition_of_done")!;
  const hostingEval = byKey.get("hosting_and_handover")!;
  const budgetEval = byKey.get("budget")!;

  let overviewVal: string;
  let overviewStatus: ClassificationStatus;
  let overviewSource: BriefField["source"];
  let overviewQuotes: string[];

  if (goalEval.confirmed_points.length > 0) {
    overviewVal = joinPoints(goalEval.confirmed_points);
    overviewStatus = "confirmed";
    overviewSource = "client_confirmed";
    overviewQuotes = goalEval.evidence_quotes;
  } else {
    const confPts = verificationResults.filter(
      (r) =>
        r.status === "confirmed" &&
        (r.decision === "pages" || r.decision === "features") &&
        r.statement.trim()
    );
    if (confPts.length > 0) {
      const cleaned = confPts
        .slice(0, 4)
        .map((r) => r.statement.trim().replace(/\.+$/, ""));
      overviewVal = `Confirmed scope mentioned: ${cleaned.join(
        "; "
      )}. Broader project overview: ${TO_BE_CONFIRMED}.`;
      overviewStatus = "unclear";
      overviewSource = "to_be_confirmed";
      overviewQuotes = confPts
        .slice(0, 4)
        .map((r) => r.matched_quote_text ?? r.quote);
    } else {
      overviewVal = TO_BE_CONFIRMED;
      overviewStatus = "missing";
      overviewSource = "to_be_confirmed";
      overviewQuotes = [];
    }
  }

  const project_overview: BriefField = {
    key: "project_overview",
    label: "Project Overview",
    decision: "project_goal",
    status: overviewStatus,
    value: overviewVal,
    supporting_quotes: overviewQuotes,
    unclear_notes: goalEval.unclear_points,
    is_edited: false,
    source: overviewSource,
  };

  const confirmed_pages = fieldFromDecision("confirmed_pages", "Confirmed Pages", pagesEval, true);
  const confirmed_features = fieldFromDecision("confirmed_features", "Confirmed Features", featuresEval, true);
  const content_requirements = buildContentField(contentEval);
  const project_goal = fieldFromDecision("project_goal", "Project Goal", goalEval, true);
  const design_direction = fieldFromDecision("design_direction", "Design Direction", lookEval);
  const deadline = fieldFromDecision("deadline", "Deadline", deadlineEval);
  const definition_of_completion = fieldFromDecision("definition_of_completion", "Definition of Completion", dodEval);
  const hosting_and_handover = fieldFromDecision("hosting_and_handover", "Hosting and Handover", hostingEval);
  const budget = fieldFromDecision("budget", "Budget", budgetEval);

  return {
    project_overview,
    confirmed_pages,
    confirmed_features,
    content_requirements,
    project_goal,
    design_direction,
    deadline,
    definition_of_completion,
    hosting_and_handover,
    budget,
    fields: [
      project_overview,
      confirmed_pages,
      confirmed_features,
      content_requirements,
      project_goal,
      design_direction,
      deadline,
      definition_of_completion,
      hosting_and_handover,
      budget,
    ],
  };
}

export function buildDeliverablesChecklist(
  verificationResults: VerificationResult[]
): DeliverableItem[] {
  const items: DeliverableItem[] = [];
  const seen = new Set<string>();
  const deliverableDecisions = new Set<DecisionKey>([
    "pages",
    "features",
    "hosting_and_handover",
    "definition_of_done",
  ]);

  let idx = 1;
  for (const res of verificationResults) {
    if (res.status !== "confirmed") continue;

    let include = deliverableDecisions.has(res.decision);
    const quoteText = (res.matched_quote_text ?? res.quote).trim();
    const lowQ = quoteText.toLowerCase();

    if (res.decision === "content") {
      if (
        ["write", "draft", "create", "stock", "source", "shoot", "you will", "agency", "developer"].some(
          (w) => lowQ.includes(w)
        )
      ) {
        include = true;
      }
    }

    if (res.decision === "hosting_and_handover") {
      if (["don't have", "do not have", "no domain", "no hosting"].some((p) => lowQ.includes(p))) {
        include = false;
      }
    }

    if (!include) continue;

    const key = res.statement.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    items.push({
      id: `del-${idx}`,
      label: res.statement.trim(),
      decision: res.decision,
      quote: quoteText,
      source_status: "confirmed",
    });
    idx++;
  }

  return items;
}

export function buildHighlights(
  originalRequest: string,
  verificationResults: VerificationResult[],
  vagueFlags: VagueTermFlag[]
): HighlightSpan[] {
  const candidates: HighlightSpan[] = [];

  for (const res of verificationResults) {
    if (res.status === "rejected") continue;
    if (res.quote_start === null || res.quote_end === null) continue;
    if (
      res.quote_start < 0 ||
      res.quote_end > originalRequest.length ||
      res.quote_start >= res.quote_end
    ) {
      continue;
    }

    const status = res.status === "confirmed" ? "confirmed" : "unclear";
    let label = DECISION_LABELS[res.decision] ?? res.decision;
    if (res.decision === "content" && res.sub_part === "images") {
      label = "Content (Images)";
    } else if (res.decision === "content" && res.sub_part === "text") {
      label = "Content (Text)";
    }

    candidates.push({
      start: res.quote_start,
      end: res.quote_end,
      text: originalRequest.slice(res.quote_start, res.quote_end),
      status,
      decision: res.decision,
      label,
      reason: res.evidence_note,
    });
  }

  for (const vf of vagueFlags) {
    if (vf.start < 0 || vf.end > originalRequest.length || vf.start >= vf.end) {
      continue;
    }
    const covered = candidates.some((c) => c.start <= vf.start && vf.end <= c.end);
    if (!covered) {
      const decision: DecisionKey =
        vf.category === "timeline"
          ? "deadline"
          : vf.category === "budget"
            ? "budget"
            : vf.category === "style"
              ? "look_and_feel"
              : "features";
      candidates.push({
        start: vf.start,
        end: vf.end,
        text: originalRequest.slice(vf.start, vf.end),
        status: "unclear",
        decision,
        label: `Vague (${vf.category})`,
        reason: vf.reason,
      });
    }
  }

  // Prefer unclear over confirmed, then longer span, then earlier start
  candidates.sort((a, b) => {
    const aRank = a.status === "unclear" ? 0 : 1;
    const bRank = b.status === "unclear" ? 0 : 1;
    if (aRank !== bRank) return aRank - bRank;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: HighlightSpan[] = [];
  for (const span of candidates) {
    let adjusted = span;
    let drop = false;
    for (const a of accepted) {
      if (adjusted.start < a.end && adjusted.end > a.start) {
        if (adjusted.end > a.end) {
          let newStart = a.end;
          while (newStart < adjusted.end && /\s/.test(originalRequest[newStart])) {
            newStart++;
          }
          if (adjusted.end - newStart >= 4) {
            adjusted = {
              ...adjusted,
              start: newStart,
              text: originalRequest.slice(newStart, adjusted.end),
            };
          } else {
            drop = true;
            break;
          }
        } else {
          drop = true;
          break;
        }
      }
    }
    if (!drop) {
      const stillOverlaps = accepted.some(
        (a) => adjusted.start < a.end && adjusted.end > a.start
      );
      if (!stillOverlaps) accepted.push(adjusted);
    }
  }

  accepted.sort((a, b) => a.start - b.start);
  return accepted;
}
