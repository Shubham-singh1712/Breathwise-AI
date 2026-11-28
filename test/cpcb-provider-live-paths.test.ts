import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import {
  cpcbProvider,
  ProviderUnavailableError,
} from '../src/lib/services/providers/CpcbDataGovInProvider.ts';

function makeRecord(city: string, state: string, station: string, pollutant: string, avg: string, lat = '28.6', lng = '77.2') {
  return {
    country: 'India',
    state,
    city,
    station,
    last_update: '28-11-2026 16:00:00',
    latitude: lat,
    longitude: lng,
    pollutant_id: pollutant,
    min_value: avg,
    max_value: avg,
    avg_value: avg,
  };
}

describe('CpcbDataGovInProvider Network & Error Paths', () => {
  it('throws ProviderUnavailableError when no API key is configured', async () => {
    const prevApi = process.env.DATA_GOV_IN_API_KEY;
    const prevDev = process.env.DATA_GOV_IN_DEV_KEY;
    delete process.env.DATA_GOV_IN_API_KEY;
    delete process.env.DATA_GOV_IN_DEV_KEY;
    try {
      await assert.rejects(
        () => cpcbProvider.fetchStationsByCity('Delhi', 'Delhi'),
        (err: unknown) => err instanceof ProviderUnavailableError
      );
    } finally {
      if (prevApi) process.env.DATA_GOV_IN_API_KEY = prevApi;
      if (prevDev) process.env.DATA_GOV_IN_DEV_KEY = prevDev;
    }
  });

  it('handles capped 10-record probe by paginating per-city and isolating 429 rate limits', async () => {
    const prevKey = process.env.DATA_GOV_IN_API_KEY;
    process.env.DATA_GOV_IN_API_KEY = 'test-key-123456';

    const originalFetch = globalThis.fetch;
    globalThis.fetch = mock.fn(async (input: string | URL | Request) => {
      const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const url = new URL(urlStr);
      const city = url.searchParams.get('filters[city]');

      if (!city) {
        // Capped bulk probe (10 of 3997)
        return new Response(
          JSON.stringify({
            status: 'ok',
            total: 3997,
            count: 10,
            limit: '10',
            offset: '0',
            records: Array.from({ length: 10 }, () =>
              makeRecord('Katihar', 'Bihar', 'Mirchaibari - BSPCB', 'PM10', 'NA')
            ),
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }

      if (city === 'Delhi') {
        return new Response(
          JSON.stringify({
            status: 'ok',
            total: 3,
            count: 3,
            records: [
              makeRecord('Delhi', 'Delhi', 'Anand Vihar, Delhi - DPCC', 'PM2.5', '150'),
              makeRecord('Delhi', 'Delhi', 'Anand Vihar, Delhi - DPCC', 'PM10', '220'),
              makeRecord('Delhi', 'Delhi', 'Anand Vihar, Delhi - DPCC', 'NO2', '45'),
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }

      // Simulate rate limit for Ludhiana
      return new Response('Rate limited', { status: 429 });
    }) as typeof fetch;

    try {
      const res = await cpcbProvider.fetchStationsByCities([
        { city: 'Delhi', state: 'Delhi' },
        { city: 'Ludhiana', state: 'Punjab' },
      ]);

      assert.equal(res.length, 2);
      assert.equal(res[0].city, 'Delhi');
      assert.ok(res[0].stations.length === 1);
      assert.ok((res[0].stations[0].aqiValue ?? 0) > 200);
      assert.equal(res[0].stations[0].isCpcbCompliant, true);

      assert.equal(res[1].city, 'Ludhiana');
      assert.equal(res[1].stations.length, 0);
      assert.equal(res[1].providerError, true);
      assert.ok(res[1].unavailableReason?.includes('429'));
    } finally {
      globalThis.fetch = originalFetch;
      if (prevKey) process.env.DATA_GOV_IN_API_KEY = prevKey;
      else delete process.env.DATA_GOV_IN_API_KEY;
    }
  });

  it('rejects HTTP 503, malformed JSON, schema mismatch, and AbortError timeouts cleanly', async () => {
    const prevKey = process.env.DATA_GOV_IN_API_KEY;
    process.env.DATA_GOV_IN_API_KEY = 'test-key-123456';
    const originalFetch = globalThis.fetch;

    try {
      // 1. HTTP 503
      globalThis.fetch = mock.fn(async () => new Response('Unavailable', { status: 503 })) as typeof fetch;
      await assert.rejects(
        () => cpcbProvider.fetchStationsByCity('Delhi', 'Delhi'),
        (err: unknown) => err instanceof ProviderUnavailableError && err.message.includes('503')
      );

      // 2. Malformed JSON
      globalThis.fetch = mock.fn(async () => new Response('{not-json', { status: 200 })) as typeof fetch;
      await assert.rejects(
        () => cpcbProvider.fetchStationsByCity('Delhi', 'Delhi'),
        (err: unknown) => err instanceof ProviderUnavailableError && err.message.includes('malformed JSON')
      );

      // 3. Schema mismatch
      globalThis.fetch = mock.fn(
        async () => new Response(JSON.stringify({ wrong: [] }), { status: 200 })
      ) as typeof fetch;
      await assert.rejects(
        () => cpcbProvider.fetchStationsByCity('Delhi', 'Delhi'),
        (err: unknown) => err instanceof ProviderUnavailableError && err.message.includes('schema validation')
      );

      // 4. Timeout (AbortError)
      globalThis.fetch = mock.fn(async () => {
        const err = new Error('The operation was aborted');
        err.name = 'AbortError';
        throw err;
      }) as typeof fetch;
      await assert.rejects(
        () => cpcbProvider.fetchStationsByCity('Delhi', 'Delhi'),
        (err: unknown) => err instanceof ProviderUnavailableError && err.message.includes('timed out')
      );
    } finally {
      globalThis.fetch = originalFetch;
      if (prevKey) process.env.DATA_GOV_IN_API_KEY = prevKey;
      else delete process.env.DATA_GOV_IN_API_KEY;
    }
  });
});
