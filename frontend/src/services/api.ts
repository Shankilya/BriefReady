import type { AnalyzeResponse, HealthResponse } from "@/types";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function checkBackendHealth(): Promise<HealthResponse | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${API_BASE_URL}/api/health`, {
      method: "POST",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as HealthResponse;
  } catch {
    return null;
  }
}

export async function analyzeRequestText(
  text: string
): Promise<AnalyzeResponse> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/api/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ text }),
    });
  } catch {
    throw new ApiError(
      "Unable to reach the BriefReady API. Make sure the backend server is running and CORS is configured.",
      0
    );
  }

  if (!res.ok) {
    let detail = `Analysis failed with status ${res.status}.`;
    try {
      const body = await res.json();
      if (typeof body?.detail === "string") {
        detail = body.detail;
      }
    } catch {
      // Keep default message
    }
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as AnalyzeResponse;
}

export const DECISION_DISPLAY_NAMES: Record<string, string> = {
  pages: "Pages",
  features: "Features",
  content: "Content",
  deadline: "Deadline",
  definition_of_done: "Definition of Done",
  project_goal: "Project Goal",
  look_and_feel: "Look and Feel",
  hosting_and_handover: "Hosting and Handover",
  budget: "Budget",
};
