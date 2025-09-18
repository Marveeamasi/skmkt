export class RateLimiter {
  private maxRequests: number;
  private windowMs: number;
  private requests: Map<string, { count: number; resetTime: number }>;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = new Map();
  }

  async isAllowed(key: string, userId?: string): Promise<boolean> {
    const rateLimitKey = userId ? `${userId}:${key}` : key;
    const currentTime = Date.now();

    // Clean up expired entries to prevent memory leaks
    this.cleanupExpired();

    const entry = this.requests.get(rateLimitKey);

    // If no entry or reset time has passed, reset the count
    if (!entry || currentTime > entry.resetTime) {
      this.requests.set(rateLimitKey, {
        count: 1,
        resetTime: currentTime + this.windowMs,
      });
      return true;
    }

    // If max requests exceeded, deny
    if (entry.count >= this.maxRequests) {
      return false;
    }

    // Increment count and allow
    entry.count += 1;
    this.requests.set(rateLimitKey, entry);
    return true;
  }

  private cleanupExpired(): void {
    const currentTime = Date.now();
    for (const [key, entry] of this.requests) {
      if (currentTime > entry.resetTime) {
        this.requests.delete(key);
      }
    }
  }
}