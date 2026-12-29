import { NextResponse } from "next/server";
import { getServerConfig } from "@/lib/briefready/config";
import type { HealthResponse } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function buildHealth(): NextResponse<HealthResponse> {
  const config = getServerConfig();
  return NextResponse.json(
    {
      status: "ok",
      ai_configured: config.aiConfigured,
      mode: config.aiConfigured ? "ai_verified" : "rules_only",
      model: config.geminiModel,
      version: config.appVersion,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function GET(): Promise<NextResponse<HealthResponse>> {
  return buildHealth();
}

export async function POST(): Promise<NextResponse<HealthResponse>> {
  return buildHealth();
}
