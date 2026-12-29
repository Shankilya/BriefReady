import type {
  AIExtractedPoint,
  ContentSubPart,
  DecisionKey,
} from "@/types";

export const VALID_DECISIONS: ReadonlySet<DecisionKey> = new Set<DecisionKey>([
  "pages",
  "features",
  "content",
  "deadline",
  "definition_of_done",
  "project_goal",
  "look_and_feel",
  "hosting_and_handover",
  "budget",
]);

const VALID_SUB_PARTS: ReadonlySet<ContentSubPart> = new Set<ContentSubPart>([
  "text",
  "images",
]);

const PLACEHOLDER_VALUES = new Set([
  "null",
  "none",
  "n/a",
  "na",
  "undefined",
  "missing",
  "not specified",
  "not mentioned",
  "unknown",
]);

export interface ParsedAIExtraction {
  extracted_points: AIExtractedPoint[];
}

function asMeaningfulString(val: unknown, maxLen: number): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  if (PLACEHOLDER_VALUES.has(trimmed.toLowerCase())) return null;
  return trimmed.slice(0, maxLen);
}

function extractJsonObjectText(rawText: string): string {
  let cleaned = rawText.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }
  if (!cleaned.startsWith("{")) {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      cleaned = cleaned.slice(start, end + 1);
    }
  }
  return cleaned;
}

/**
 * Strictly validate an AI JSON payload into AIExtractedPoint[].
 * Intentionally strips any `status` / `classification` field so AI can NEVER
 * decide final classification — only the independent Evidence Gate can.
 */
export function parseAIExtractionJson(rawText: string): ParsedAIExtraction {
  const cleaned = extractJsonObjectText(rawText);
  const parsed: unknown = JSON.parse(cleaned);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("AI response root must be a JSON object.");
  }

  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.extracted_points)) {
    throw new Error("AI response missing 'extracted_points' array.");
  }

  const points: AIExtractedPoint[] = [];

  for (const item of record.extracted_points) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      continue;
    }
    const obj = item as Record<string, unknown>;

    const rawDecision =
      typeof obj.decision === "string" ? obj.decision.trim().toLowerCase() : "";
    if (!VALID_DECISIONS.has(rawDecision as DecisionKey)) {
      continue;
    }

    const statement = asMeaningfulString(obj.statement, 300);
    const quote = asMeaningfulString(obj.quote, 500);
    // Ignore placeholder entries that open-source models occasionally emit for absent categories.
    if (!statement || !quote) {
      continue;
    }

    let subPart: ContentSubPart | null = null;
    if (
      rawDecision === "content" &&
      typeof obj.sub_part === "string"
    ) {
      const sp = obj.sub_part.trim().toLowerCase();
      if (VALID_SUB_PARTS.has(sp as ContentSubPart)) {
        subPart = sp as ContentSubPart;
      }
    }

    const suggested =
      typeof obj.suggested_interpretation === "string" &&
      !PLACEHOLDER_VALUES.has(obj.suggested_interpretation.trim().toLowerCase())
        ? obj.suggested_interpretation.trim().slice(0, 300)
        : "";

    points.push({
      decision: rawDecision as DecisionKey,
      sub_part: subPart,
      statement,
      quote,
      suggested_interpretation: suggested,
    });
  }

  return { extracted_points: points };
}
