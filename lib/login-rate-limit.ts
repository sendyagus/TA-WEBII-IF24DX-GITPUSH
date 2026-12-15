/**
 * Rate-limit login di memori proses: maksimal 10 kegagalan per
 * kombinasi IP + email dalam jendela 15 menit. Login yang berhasil
 * mereset hitungan. State hilang saat proses restart dan tidak
 * dibagi antar-instance; cukup untuk menahan credential stuffing
 * pada deployment satu instance.
 */

export const LOGIN_MAX_FAILURES = 10;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

interface FailureEntry {
  count: number;
  windowStart: number;
}

const failures = new Map<string, FailureEntry>();

export function loginRateLimitKey(ip: string, email: string): string {
  return `${ip}\n${email}`;
}

function pruneExpired(now: number): void {
  for (const [key, entry] of failures) {
    if (now - entry.windowStart >= LOGIN_WINDOW_MS) {
      failures.delete(key);
    }
  }
}

export interface LoginRateLimitStatus {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function checkLoginRateLimit(
  key: string,
  now: number = Date.now()
): LoginRateLimitStatus {
  const entry = failures.get(key);
  if (!entry || now - entry.windowStart >= LOGIN_WINDOW_MS) {
    if (entry) {
      failures.delete(key);
    }
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (entry.count < LOGIN_MAX_FAILURES) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  return {
    allowed: false,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((entry.windowStart + LOGIN_WINDOW_MS - now) / 1000)
    ),
  };
}

export function recordLoginFailure(
  key: string,
  now: number = Date.now()
): void {
  if (failures.size > 10_000) {
    pruneExpired(now);
  }
  const entry = failures.get(key);
  if (!entry || now - entry.windowStart >= LOGIN_WINDOW_MS) {
    failures.set(key, { count: 1, windowStart: now });
    return;
  }
  entry.count += 1;
}

export function resetLoginRateLimit(key: string): void {
  failures.delete(key);
}
