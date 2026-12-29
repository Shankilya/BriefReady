export type AIProvider = "nvidia" | "gemini" | "none";

export interface ServerConfig {
  appName: string;
  appVersion: string;
  aiProvider: AIProvider;
  nvidiaApiKey: string;
  nvidiaModel: string;
  geminiApiKey: string;
  geminiModel: string;
  aiTimeoutMs: number;
  forceRulesOnly: boolean;
  maxRequestLength: number;
  rateLimitPerMinute: number;
  aiConfigured: boolean;
  activeModel: string;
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
  overrides?: Partial<Omit<ServerConfig, "aiConfigured" | "aiProvider" | "activeModel">> & {
    aiProvider?: AIProvider;
  }
): ServerConfig {
  const nvidiaApiKey = (
    overrides?.nvidiaApiKey ?? process.env.NVIDIA_API_KEY ?? ""
  ).trim();
  const geminiApiKey = (
    overrides?.geminiApiKey ?? process.env.GEMINI_API_KEY ?? ""
  ).trim();
  const forceRulesOnly =
    overrides?.forceRulesOnly ?? parseBool(process.env.FORCE_RULES_ONLY);

  const nvidiaModel = (
    overrides?.nvidiaModel ??
    process.env.NVIDIA_MODEL ??
    "nvidia/nemotron-3.5-lightning-30b-a3b"
  ).trim();
  const geminiModel = (
    overrides?.geminiModel ??
    process.env.GEMINI_MODEL ??
    "gemini-3.5-flash-lite"
  ).trim();

  const requested = (
    overrides?.aiProvider ??
    process.env.AI_PROVIDER ??
    ""
  )
    .trim()
    .toLowerCase();

  let aiProvider: AIProvider = "none";
  if (!forceRulesOnly) {
    if (requested === "nvidia" && nvidiaApiKey) {
      aiProvider = "nvidia";
    } else if (requested === "gemini" && geminiApiKey) {
      aiProvider = "gemini";
    } else if (requested === "none") {
      aiProvider = "none";
    } else if (nvidiaApiKey) {
      aiProvider = "nvidia";
    } else if (geminiApiKey) {
      aiProvider = "gemini";
    }
  }

  const activeModel =
    aiProvider === "nvidia"
      ? nvidiaModel
      : aiProvider === "gemini"
        ? geminiModel
        : "rules-only";

  return {
    appName: overrides?.appName ?? "BriefReady API",
    appVersion: overrides?.appVersion ?? "2.1.0",
    aiProvider,
    nvidiaApiKey,
    nvidiaModel,
    geminiApiKey,
    geminiModel,
    aiTimeoutMs:
      overrides?.aiTimeoutMs ??
      parseIntBounded(
        process.env.AI_TIMEOUT_MS ?? process.env.GEMINI_TIMEOUT_MS,
        20000,
        1000,
        45000
      ),
    forceRulesOnly,
    maxRequestLength:
      overrides?.maxRequestLength ??
      parseIntBounded(process.env.MAX_REQUEST_LENGTH, 8000, 100, 20000),
    rateLimitPerMinute:
      overrides?.rateLimitPerMinute ??
      parseIntBounded(process.env.RATE_LIMIT_PER_MINUTE, 20, 1, 300),
    aiConfigured: aiProvider !== "none",
    activeModel,
  };
}
