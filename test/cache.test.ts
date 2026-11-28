import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { EnvironmentalDataCache } from '../src/lib/services/cache/EnvironmentalDataCache.ts';

describe('EnvironmentalDataCache', () => {
  let cache: EnvironmentalDataCache;

  beforeEach(() => {
    cache = EnvironmentalDataCache.getInstance();
    cache.clear();
  });

  it('stores and retrieves fresh cached values', () => {
    cache.set('key1', { temp: 25 }, 10, 60);
    const result = cache.get<{ temp: number }>('key1');
    assert.ok(result);
    assert.equal(result.data.temp, 25);
    assert.equal(result.isStale, false);
  });

  it('handles TTL expiration and returns null when stale is disallowed', async () => {
    // Set 0 second TTL
    cache.set('expiredKey', { val: 'test' }, 0, 10);
    // Allow minimal tick for timestamp comparison
    await new Promise((r) => setTimeout(r, 10));

    // Fresh retrieval should return null
    const freshOnly = cache.get('expiredKey', false);
    assert.equal(freshOnly, null);

    // Stale retrieval should return stale entry
    const allowStale = cache.get<{ val: string }>('expiredKey', true);
    assert.ok(allowStale);
    assert.equal(allowStale.data.val, 'test');
    assert.equal(allowStale.isStale, true);
  });

  it('coalesces concurrent requests to avoid duplicate upstream calls', async () => {
    let callCount = 0;
    const fetcher = async () => {
      callCount++;
      await new Promise((r) => setTimeout(r, 50));
      return { telemetry: 'live_data' };
    };

    // Trigger 3 concurrent requests simultaneously for the same key
    const [p1, p2, p3] = await Promise.all([
      cache.getOrFetch('dedupKey', fetcher),
      cache.getOrFetch('dedupKey', fetcher),
      cache.getOrFetch('dedupKey', fetcher),
    ]);

    assert.equal(p1.data.telemetry, 'live_data');
    assert.equal(p2.data.telemetry, 'live_data');
    assert.equal(p3.data.telemetry, 'live_data');

    // Crucial: Upstream fetcher was called exactly ONCE!
    assert.equal(callCount, 1);
  });

  it('invalidates specified keys cleanly', () => {
    cache.set('toDelete', 123);
    assert.ok(cache.get('toDelete'));
    cache.invalidate('toDelete');
    assert.equal(cache.get('toDelete'), null);
  });
});

