/**
 * Rate limiter sederhana berbasis in-memory (per instance server).
 * Cocok untuk development dan single-instance production.
 *
 * Setiap IP/key dibatasi maksimal `maxRequests` per `windowMs`.
 * Setelah melebihi batas, request ditolak dengan status 429.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const stores = new Map<string, RateLimitEntry>();

/**
 * Cek apakah key masih dalam batas rate limit.
 *
 * @param key - Identifier unik (mis. IP address atau API key)
 * @param maxRequests - Maksimal request per window
 * @param windowMs - Durasi window dalam milidetik
 * @returns { allowed, remaining, resetAt }
 */
export function rateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const entry = stores.get(key);

  if (!entry || now >= entry.resetAt) {
    // Window baru atau entry tidak ada
    stores.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, resetAt: now + windowMs };
  }

  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }

  entry.count++;
  return { allowed: true, remaining: maxRequests - entry.count, resetAt: entry.resetAt };
}

/**
 * Reset semua entri rate limit (digunakan untuk testing).
 */
export function resetRateLimit(): void {
  stores.clear();
}
