const WINDOW_MS = 60_000;
const buckets = new Map<string, number[]>();

export function resetRateLimits(): void {
  buckets.clear();
}

export function checkRateLimit(
  clientIp: string,
  limitPerMinute: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const prev = buckets.get(clientIp) ?? [];
  const active = prev.filter((ts) => now - ts < WINDOW_MS);

  if (active.length >= limitPerMinute) {
    const oldest = active[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - oldest)) / 1000)
    );
    buckets.set(clientIp, active);
    return { allowed: false, retryAfterSeconds };
  }

  active.push(now);
  buckets.set(clientIp, active);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim() || "unknown";
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}
