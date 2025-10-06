/**
 * Rate Limiting Middleware
 * In-memory rate limiter for API endpoints
 */

import { RateLimitError } from '../errors';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/**
 * In-memory rate limiter
 */
export class RateLimiter {
  private requests: Map<string, RateLimitEntry> = new Map();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number = 10, windowMs: number = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;

    // Cleanup expired entries every minute
    setInterval(() => this.cleanupExpired(), 60000);
  }

  /**
   * Check if request is within rate limit
   * @param identifier - Unique identifier (IP address)
   * @throws RateLimitError if exceeded
   */
  checkRateLimit(identifier: string): void {
    const now = Date.now();
    const entry = this.requests.get(identifier);

    // First request or window expired
    if (!entry || now > entry.resetAt) {
      this.requests.set(identifier, {
        count: 1,
        resetAt: now + this.windowMs,
      });
      return;
    }

    // Within window
    if (entry.count < this.maxRequests) {
      entry.count++;
      return;
    }

    // Rate limit exceeded
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    throw new RateLimitError(
      `Rate limit exceeded. Maximum ${this.maxRequests} requests per ${this.windowMs / 1000} seconds. Try again in ${retryAfter} seconds.`,
      retryAfter
    );
  }

  /**
   * Cleanup expired entries
   */
  private cleanupExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.requests.entries()) {
      if (now > entry.resetAt) {
        this.requests.delete(key);
      }
    }
  }

  /**
   * Get current count for identifier (for testing)
   */
  getCount(identifier: string): number {
    const entry = this.requests.get(identifier);
    if (!entry || Date.now() > entry.resetAt) {
      return 0;
    }
    return entry.count;
  }

  /**
   * Reset rate limit for identifier (for testing)
   */
  reset(identifier: string): void {
    this.requests.delete(identifier);
  }

  /**
   * Clear all rate limits (for testing)
   */
  clear(): void {
    this.requests.clear();
  }
}

// Singleton instance
const rateLimiter = new RateLimiter(
  parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '10'),
  parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000')
);

export default rateLimiter;
