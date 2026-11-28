# PromptWars Corrective Phase 1 — Completion Report

**Date:** 2026-11-27  
**Scope:** AI safety and CPCB data integrity only

## 1. Root Cause of Unsafe AI Recommendation

The deterministic recommendation fallback classified only `Unhealthy`, `Very Unhealthy`, `Hazardous`, and `Severe` as high risk. It omitted CPCB `Very Poor` and did not distinguish categories from different AQI scales. The fallback's final `else` branch therefore generated “Outdoor activity is generally safe” for a CPCB reading of 351 classified as `Very Poor`.

The Gemini output path had no independent post-validation safety overlay. A missing key or invalid/malformed model response fell back to the same unsafe logic.

## 2. Exact Changes Made

### AI safety

- Added scale-aware safety assessment in [airQualitySafety.ts](src/lib/services/airQualitySafety.ts).
- Added separate CPCB, US EPA, and European category mappings.
- Added deterministic handling for:
  - CPCB `Very Poor` and `Severe`
  - US EPA `Unhealthy`, `Very Unhealthy`, and `Hazardous`
  - European `Poor`, `Very Poor`, and `Extremely Poor`
  - missing readings
  - stale readings
  - missing pollutants
  - demonstration data
- Added vulnerable-household safeguards for infants/children, elderly members, respiratory conditions, and heart conditions.
- Added a model-output safety overlay in [recommendationService.ts](src/lib/services/recommendationService.ts). High-risk model recommendations cannot retain “generally safe” outdoor wording.
- Updated the direct chat fallback in [aiService.ts](src/lib/services/aiService.ts) so missing, stale, and invalid data never infer normal outdoor safety.

### CPCB integration

- Corrected [schemas-cpcb.ts](src/lib/schemas-cpcb.ts) to accept the provider's pagination fields as either string or number.
- Updated [types-cpcb.ts](src/lib/types-cpcb.ts) to match the real response types.
- Increased the provider timeout from 8 seconds to 15 seconds.
- Preserved the offset=0 pagination argument.
- Fixed station last-update comparison to parse timestamps instead of comparing DD-MM-YYYY strings lexically.
- Preserved station IDs, names, coordinates, pollutant values, observation timestamps, retrieval timestamps, and provider metadata.
- Kept CPCB response values as ground observations with `cpcb_methodology_calculated`; they are not presented as published official CPCB AQI values.

### Data provenance

- Marked static [verifiedStations.ts](src/lib/data/verifiedStations.ts) records as `static_fallback`, stale, and explicitly not live observations.
- Updated the landing globe fallback to use `static_fallback` rather than `live_cpcb`.
- Changed globe labels and station matrix labels to distinguish:
  - live CPCB station data
  - static fallback or demonstration records
- Live observations from CPCB retain provider, station, scale, observation timestamp, retrieval timestamp, freshness, and compliance metadata.

## 3. CPCB Provider Failure Root Cause

The provider returned HTTP 200, but the Zod response schema required `total`, `count`, `limit`, and `offset` to be numbers. The real data.gov.in response contains strings such as:

- `"total": "3962"`
- `"count": "2"`
- `"limit": "2"`
- `"offset": "0"`

That mismatch caused schema validation failure and HTTP 503 responses. The first runtime attempt was also affected by the provider timeout of 8 seconds.

## 4. Actual Provider Response Validation Evidence

A direct live data.gov.in request returned HTTP 200 and included metadata and records matching the resource structure.

The Next.js station endpoint was then rechecked after the timeout and schema corrections:

- `GET /api/air-quality/stations?state=Delhi&city=Delhi`
- HTTP status: **200**
- Genuine station records included Pusa, Sirifort, Lodhi Road, Commonwealth Sports Complex, Chandni Chowk, Chhawla, and Narela.
- Records included real station names, Delhi coordinates, original `last_update` values, pollutant measurements, and provider/retrieval metadata.
- The response explicitly marks each AQI as CPCB methodology-calculated and marks stations with insufficient pollutant coverage as `insufficient_pollutants`.

The integration is therefore genuinely verified, not simulated.

## 5. Files Modified

- [airQualitySafety.ts](src/lib/services/airQualitySafety.ts)
- [recommendationService.ts](src/lib/services/recommendationService.ts)
- [aiService.ts](src/lib/services/aiService.ts)
- [schemas-cpcb.ts](src/lib/schemas-cpcb.ts)
- [types-cpcb.ts](src/lib/types-cpcb.ts)
- [CpcbDataGovInProvider.ts](src/lib/services/providers/CpcbDataGovInProvider.ts)
- [verifiedStations.ts](src/lib/data/verifiedStations.ts)
- [LandingSection.tsx](src/components/landing/LandingSection.tsx)
- [recommendation-service.test.ts](test/recommendation-service.test.ts)
- [cpcb-integration.test.ts](test/cpcb-integration.test.ts)
- [data-separation-and-error-handling.test.ts](test/data-separation-and-error-handling.test.ts)

## 6. Automated Tests Executed

### TypeScript

- `npx tsc --noEmit`
- Result: **passed**

### Automated test suite

- `npm test`
- Result: **76 passed, 0 failed**

Coverage added or updated for:

- CPCB categories
- US EPA categories
- European categories
- stale and missing readings
- missing pollutants
- vulnerable profiles
- real data.gov.in pagination-string fields
- CPCB station parsing
- static/live/demonstration separation

## 7. Remaining Blockers

- Gemini API credentials were not configured in the tested environment, so external Gemini response quality remains unverified. Deterministic fallback behavior is verified.
- The CPCB provider uses the development sample key when no private key is configured. A production deployment should provide `DATA_GOV_IN_API_KEY`.
- Live station observations can still have incomplete pollutant coverage. The provider now preserves that limitation and rejects official-compliance claims where fewer than three pollutants or no particulate reading are available.

## 8. Updated Alignment Assessment

### Estimated score: 58 / 100

| Category | Before | After |
|---|---:|---:|
| Core problem coverage | 17 | 20 |
| Functional requirement completeness | 11 | 15 |
| Real-world functionality and reliability | 8 | 12 |
| Target-user value and usability | 8 | 9 |
| Evidence, traceability and verification | 2 | 2 |
| **Total** | **46** | **58** |

The score increases because:

- CPCB station integration is now runtime-verified.
- Unsafe fallback behavior is corrected and covered by tests.
- Static records are no longer presented as live.
- Stale and missing readings use uncertainty rather than false certainty.

The score remains below full alignment because:

- Gemini remains optional/unverified.
- Community and impact features remain browser-local.
- Indoor sensors are not integrated.
- No shared authentication/database backend was found.
