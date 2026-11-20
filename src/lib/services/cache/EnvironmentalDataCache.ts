interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
  swrExpiresAt: number;
}

export class EnvironmentalDataCache {
  private static instance: EnvironmentalDataCache;
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private inFlightRequests: Map<string, Promise<unknown>> = new Map();

  private constructor() {
    // Periodic cleanup of expired entries every 10 minutes
    if (typeof setInterval !== 'undefined') {
      setInterval(() => this.cleanup(), 10 * 60 * 1000).unref?.();
    }
  }

  public static getInstance(): EnvironmentalDataCache {
    if (!EnvironmentalDataCache.instance) {
      EnvironmentalDataCache.instance = new EnvironmentalDataCache();
    }
    return EnvironmentalDataCache.instance;
  }

  /**
   * Get an item from the cache.
   * If allowStale is true, returns data within the SWR window.
   */
  public get<T>(key: string, allowStale: boolean = true): { data: T; isStale: boolean; ageMs: number } | null {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;

    const now = Date.now();
    const isFresh = now <= entry.expiresAt;
    const isWithinSwr = now <= entry.swrExpiresAt;

    if (isFresh) {
      return { data: entry.data, isStale: false, ageMs: now - entry.timestamp };
    }

    if (allowStale && isWithinSwr) {
      return { data: entry.data, isStale: true, ageMs: now - entry.timestamp };
    }

    // Completely expired beyond SWR grace period
    if (now > entry.swrExpiresAt) {
      this.cache.delete(key);
    }
    return null;
  }

  /**
   * Set an item in the cache.
   * ttlSeconds: Duration in seconds for fresh data (e.g. 900 for 15 mins)
   * swrTtlSeconds: Grace duration in seconds to serve stale data while revalidating (e.g. 7200 for 2 hours)
   */
  public set<T>(key: string, data: T, ttlSeconds: number = 900, swrTtlSeconds: number = 7200): void {
    const now = Date.now();
    this.cache.set(key, {
      data,
      timestamp: now,
      expiresAt: now + ttlSeconds * 1000,
      swrExpiresAt: now + swrTtlSeconds * 1000,
    });
  }

  /**
   * Request deduplication wrapper:
   * If multiple requests for the same key happen concurrently, coalesces them into a single in-flight promise.
   */
  public async getOrFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlSeconds: number = 900,
    swrTtlSeconds: number = 7200
  ): Promise<{ data: T; fromCache: boolean; isStale: boolean }> {
    // 1. Check fresh cache first
    const cached = this.get<T>(key, false);
    if (cached) {
      return { data: cached.data, fromCache: true, isStale: false };
    }

    // 2. Check in-flight promise to avoid duplicate concurrent calls
    if (this.inFlightRequests.has(key)) {
      try {
        const data = (await this.inFlightRequests.get(key)) as T;
        return { data, fromCache: true, isStale: false };
      } catch {
        // If in-flight fails, proceed to try again below
      }
    }

    // 3. Initiate fetcher and record in-flight promise
    const promise = (async () => {
      try {
        const freshData = await fetcher();
        this.set(key, freshData, ttlSeconds, swrTtlSeconds);
        return freshData;
      } finally {
        this.inFlightRequests.delete(key);
      }
    })();

    this.inFlightRequests.set(key, promise);

    try {
      const data = await promise;
      return { data, fromCache: false, isStale: false };
    } catch (err) {
      // 4. On error, fallback to stale cached data if available within SWR window
      const staleCached = this.get<T>(key, true);
      if (staleCached) {
        return { data: staleCached.data, fromCache: true, isStale: true };
      }
      throw err;
    }
  }

  public invalidate(key: string): void {
    this.cache.delete(key);
  }

  public clear(): void {
    this.cache.clear();
    this.inFlightRequests.clear();
  }

  public size(): number {
    return this.cache.size;
  }

  private cleanup(): void {
    const now = Date.now();
    this.cache.forEach((entry, key) => {
      if (now > entry.swrExpiresAt) {
        this.cache.delete(key);
      }
    });
  }
}

export const envCache = EnvironmentalDataCache.getInstance();
