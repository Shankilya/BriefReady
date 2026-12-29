export interface ServerConfig {
  appName: string;
  appVersion: string;
  geminiApiKey: string;
  geminiModel: string;
  geminiTimeoutMs: number;
  forceRulesOnly: boolean;
  maxRequestLength: number;
  rateLimitPerMinute: number;
  aiConfigured: boolean;
}

function parseIntBounded(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  const n = Number.parseInt(raw ?? "", 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function parseBool(raw: string | undefined): boolean {
  if (!raw) return false;
  return ["1", "true", "yes", "on"].includes(raw.trim().toLowerCase());
}

export function getServerConfig(
  overrides?: Partial<Omit<ServerConfig, "aiConfigured">>
): ServerConfig {
  const geminiApiKey = (
    overrides?.geminiApiKey ?? process.env.GEMINI_API_KEY ?? ""
  ).trim();
  const forceRulesOnly =
    overrides?.forceRulesOnly ?? parseBool(process.env.FORCE_RULES_ONLY);

  return {
    appName: overrides?.appName ?? "BriefReady API",
    appVersion: overrides?.appVersion ?? "2.0.0",
    geminiApiKey,
    geminiModel: (
      overrides?.geminiModel ??
      process.env.GEMINI_MODEL ??
      "gemini-3.5-flash-lite"
    ).trim(),
    geminiTimeoutMs:
      overrides?.geminiTimeoutMs ??
      parseIntBounded(process.env.GEMINI_TIMEOUT_MS, 12000, 1000, 45000),
    forceRulesOnly,
    maxRequestLength:
      overrides?.maxRequestLength ??
      parseIntBounded(process.env.MAX_REQUEST_LENGTH, 8000, 100, 20000),
    rateLimitPerMinute:
      overrides?.rateLimitPerMinute ??
      parseIntBounded(process.env.RATE_LIMIT_PER_MINUTE, 20, 1, 300),
    aiConfigured: Boolean(geminiApiKey) && !forceRulesOnly,
  };
}
