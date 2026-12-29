import { NextResponse } from "next/server";
import { getServerConfig } from "@/lib/briefready/config";
import { runAnalysis } from "@/lib/briefready/pipeline";
import { checkRateLimit, getClientIp } from "@/lib/briefready/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request): Promise<NextResponse> {
  const config = getServerConfig();
  const clientIp = getClientIp(request.headers);
  const limit = checkRateLimit(clientIp, config.rateLimitPerMinute);

  if (!limit.allowed) {
    return NextResponse.json(
      {
        detail:
          "Rate limit exceeded. Please wait a moment before analysing another request.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { detail: "Invalid JSON request body." },
      { status: 422, headers: { "Cache-Control": "no-store" } }
    );
  }

  const text =
    body && typeof body === "object" && "text" in body
      ? (body as { text?: unknown }).text
      : undefined;

  if (typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json(
      { detail: "Please paste a non-empty project request to analyse." },
      { status: 422, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (text.length > config.maxRequestLength) {
    return NextResponse.json(
      {
        detail: `Request is too long (${text.length.toLocaleString()} characters). Please limit requests to ${config.maxRequestLength.toLocaleString()} characters.`,
      },
      { status: 413, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    // Preserve `text` verbatim — never store or log client message content.
    const result = await runAnalysis(text, config);
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      {
        detail:
          "Unable to complete analysis right now. Please try again in a moment.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
