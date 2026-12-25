/*
 * Per-visitor rate limiting, held in server memory.
 *
 * Counters are kept separately by each server instance and reset when it
 * restarts, so on serverless hosting this slows abuse down rather than
 * enforcing an exact quota. Use a shared store such as Redis for that.
 */
const LIMITS = [
  { windowMs: 60 * 1000, max: 10 },
  { windowMs: 24 * 60 * 60 * 1000, max: 200 },
];
const LONGEST_WINDOW_MS = Math.max(...LIMITS.map((limit) => limit.windowMs));
const MAX_TRACKED_VISITORS = 10_000;

/* Times of each visitor's accepted requests, oldest first. */
const requests = new Map<string, number[]>();

/**
 * Records a request. Returns 0 if it is allowed, otherwise the number of
 * seconds until the visitor may try again.
 */
export function checkRateLimit(visitor: string, now = Date.now()): number {
  const times = (requests.get(visitor) ?? []).filter(
    (time) => now - time < LONGEST_WINDOW_MS
  );

  let waitMs = 0;

  for (const { windowMs, max } of LIMITS) {
    // The request that must leave the window before another one fits.
    const blocking = times[times.length - max];

    if (blocking !== undefined) {
      waitMs = Math.max(waitMs, blocking + windowMs - now);
    }
  }

  if (waitMs <= 0) times.push(now);

  // Re-inserting keeps the map ordered by last activity, so the visitor
  // dropped when it is full is the one idle for longest.
  requests.delete(visitor);
  requests.set(visitor, times);

  if (requests.size > MAX_TRACKED_VISITORS) {
    const idlest = requests.keys().next().value;
    if (idlest !== undefined) requests.delete(idlest);
  }

  return Math.max(0, Math.ceil(waitMs / 1000));
}

/**
 * Identifies the visitor by IP address. Vercel sets x-forwarded-for itself;
 * on other hosts, make sure your proxy overwrites it, or it can be faked.
 */
export function getVisitor(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}
