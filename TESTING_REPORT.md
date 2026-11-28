# Testing Report — BreatheWise

## 1. Test Strategy
Testing uses Node's built-in test runner (`node --experimental-strip-types --test test/**/*.test.ts`) for unit, integration, and security tests, plus Playwright (`test/e2e/*.spec.ts`) for browser E2E specifications.

## 2. Automated Test Suite Results (Post-Remediation)

- **Command**: `node --experimental-strip-types --test test/**/*.test.ts`
- **Result**: **89 / 89 passing (0 failed, 0 skipped, 17 suites, ~7.0s)**

| Test File | Scope | Status |
|---|---|---|
| `test/aqi-classification.test.ts` | US EPA, Indian CPCB NAQI breakpoints, multi-pollutant >=3 + PM rule, EU EAQI | Pass |
| `test/cache.test.ts` | `EnvironmentalDataCache` TTL, SWR stale fallback, concurrent coalescing, invalidation | Pass |
| `test/cpcb-integration.test.ts` | data.gov.in schema validation, `NA` -> `null`, timestamp parsing, Bhubaneswar/Delhi/Ludhiana city safety, haversine nearest, 401/429 handling (mocked HTTP/pure unit) | Pass |
| `test/data-separation-and-error-handling.test.ts` | Demo vs live data separation and provider fallback handling | Pass |
| `test/impact-and-community.test.ts` | Deterministic CO2e impact calculation, community membership & deduplication | Pass |
| `test/persistent-auth.test.ts` | SQLite auth registration, login, session persistence, logout invalidation, IDOR checks | Pass |
| `test/pollutant-formatting.test.ts` | Null/NaN pollutant display and observation freshness labels | Pass |
| `test/recommendation-service.test.ts` | Deterministic safety rules for Very Poor AQI, stale/missing data, vulnerable households | Pass |
| `test/security-hardening.test.ts` | Cross-origin `Origin` & `Referer` CSRF rejection, rate limiting + window reset, prompt injection sanitization, AI deterministic safety fallback | Pass |
| `test/weather-provider.test.ts` | WMO weather code mapping & thermal inversion risk calculation | Pass |

## 3. E2E Specifications & Limitations
- Playwright E2E specs exist in `test/e2e/core.spec.ts` and `test/e2e/phase8.spec.ts` targeting `http://127.0.0.1:3001`.
- Note: Automated `npx playwright test` was not re-run in this phase after stopping the dev server for `npm run build` verification; live headless browser rendering of the homepage and WebGL Earth-at-night canvas was verified in Phase 7D via Microsoft Edge headless captures (`screenshot-phase7d-surface-night.png`, `screenshot-phase7d-clouds.png`, `screenshot-phase7d-final.png`).
- Code coverage percentages (statement/branch/function/line) were not collected with `--experimental-test-coverage` in this run.
