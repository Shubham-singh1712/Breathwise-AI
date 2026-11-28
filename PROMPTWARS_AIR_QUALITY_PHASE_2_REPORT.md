# PromptWars Air Quality Phase 2 — Location, Station, and Freshness Report

**Date:** 2026-11-27  
**Scope:** Location resolution, CPCB station discovery, station-safe selection, freshness, caching, and globe data integrity.

## 1. Location Architecture Inspected

The location flow previously relied on:

- `LocationInfo` values with name, region, country, latitude, longitude, and ID.
- Browser coordinates and Open-Meteo geocoding.
- Frontend fallback matching against a static station registry.
- Independent landing-panel and globe station guesses.
- Frontend and backend cache keys that did not always include city identity.

The selected location now includes:

- Stable location ID
- City
- State/region
- Country
- Latitude
- Longitude

Location definitions were updated in [LocationService.ts](src/lib/services/providers/LocationService.ts), including verified preset metadata for Delhi NCR, Ludhiana, and Bhubaneswar.

## 2. Changes Made

### Location resolution

- Added `city` and `state` fields to `LocationInfo`.
- Added Bhubaneswar to the preset location registry.
- Added city/state values to Open-Meteo geocoding results.
- Added browser-geolocation city/state fallback fields.
- Added a selected-location state in [page.tsx](src/app/page.tsx).

### Location request safety

- Abort previous telemetry requests when a new location is selected.
- Added location identity guards before applying asynchronous responses.
- Prevented stale Delhi/Ludhiana/Bhubaneswar responses from replacing the latest selection.

### Station discovery

- City endpoint now remains the primary India CPCB discovery mechanism.
- Station results are filtered by city and state.
- Same-city filtering is performed through [CpcbDataGovInProvider.ts](src/lib/services/providers/CpcbDataGovInProvider.ts).
- A station may only be selected if it has valid latitude and longitude.
- Missing station data now presents:

  "No verified CPCB monitoring station is currently available for this location."

- Nearby results from a different city are treated as explicitly labeled alternatives.

### Cache identity

- Nearest-station cache keys include provider, city, state, latitude, longitude, and radius.
- Open-Meteo telemetry cache keys include provider, coordinates, AQI scale, and location hint.
- City and station routes remain keyed by city/state or station ID.

### Globe integrity

- Removed static registry station markers as current observations.
- Globe station projection now receives only live city station observations.
- Radar mode now renders only available station records.
- Unavailable station state hides the active station AQI pin.
- Duplicate station IDs are not added to projected markers.

### Freshness

- Freshness uses the original `last_update` provider timestamp.
- Configurable thresholds were added to [.env.example](.env.example):
  - Fresh: 60 minutes
  - Delayed: 180 minutes
  - Stale: 720 minutes
- Cached responses remain labelled cached/stale fallback and are not presented as live observations.

## 3. Verified CPCB Stations by City

### Delhi

Live city route verified with 7 stations:

- Pusa, Delhi - DPCC
- Nehru Nagar, Delhi - DPCC
- IMD Lodhi Road, Delhi - IITM
- Commonwealth Sports Complex, Delhi - DPCC
- Chandni Chowk, Delhi - IITM
- Chhawla, Delhi-DPCC
- Narela, Delhi - DPCC

### Ludhiana

Live city route verified with 1 station:

- Punjab Agricultural University, Ludhiana - PPCB

### Bhubaneswar

Live city route verified with 1 station:

- Lingraj Mandir, Bhubaneswar - OSPCB

## 4. Actual API Requests and Responses

Verified Next.js city endpoints:

- `GET /api/air-quality/city/Delhi?state=Delhi`
- `GET /api/air-quality/city/Ludhiana?state=Punjab`
- `GET /api/air-quality/city/Bhubaneswar?state=Odisha`

All three returned HTTP 200 and station arrays matching the requested city.

The provider observation timestamp for these live checks was:

- `2026-11-27T13:30:00.000Z`

The application also retained each station's latitude, longitude, station ID, pollutant measurements, provider, retrieval timestamp, and AQI methodology metadata.

## 5. Freshness Rules

The provider uses the original CPCB `last_update` timestamp:

- Fresh: younger than 60 minutes
- Recent/delayed: 60 to 180 minutes
- Delayed: 180 to 720 minutes
- Stale: older than 720 minutes
- Unknown: missing or unparseable timestamp

Cache status is separate from observation freshness. A fresh cache entry is not relabeled as a live provider observation.

## 6. Cache Strategy

- In-memory environmental cache.
- Provider/location/station/scale-aware cache keys.
- Fresh TTL and stale-while-revalidate TTL.
- In-flight request deduplication.
- Response abort on rapid frontend location changes.
- Identity check before replacing the frontend air-quality state.
- Failed provider requests do not reuse a cache entry from another location.

## 7. Location-Switching Test Results

Live verification produced:

- Delhi → 7 Delhi stations
- Ludhiana → 1 Ludhiana station
- Bhubaneswar → 1 Bhubaneswar station
- No evidence of Delhi data appearing under Ludhiana or Bhubaneswar.
- No evidence of Ludhiana or Bhubaneswar data appearing under Delhi.

Rapid switching protection is implemented with AbortController and location identity checks. Automated browser race timing was not available, so the final visual browser race should be manually retested.

## 8. Globe Marker Verification

The globe no longer uses static station values as live markers.

It now:

- Uses only city station observations returned by the verified provider.
- Uses station coordinates.
- Uses station AQI values.
- Uses provider observation timestamps.
- Deduplicates station IDs.
- Hides the active marker when no live station is available.

The globe has no arbitrary Delhi/Mumbai/Bengaluru AQI cards in radar mode.

## 9. Remaining Limitations

- Browser visual verification was not possible for every rapid switch.
- A no-CPCB-location outside India cannot use the India-only city endpoint and should rely on the Open-Meteo supplemental source.
- Many live CPCB stations have incomplete pollutant coverage. Partial pollutant observations are clearly marked `insufficient_pollutants`.
- CPCB AQI values calculated from partial station coverage are not relabeled as compliant official CPCB AQI.
- The nearest-station provider currently has to scan broad provider records and may return no result; direct city discovery is therefore the reliable path.

## 10. Automated Tests

TypeScript:

- `npx tsc --noEmit` passed.

Test suite:

- 77 tests passed.
- 0 tests failed.

Live tests:

- Delhi city: HTTP 200, 7 matching Delhi stations.
- Ludhiana city: HTTP 200, 1 matching Ludhiana station.
- Bhubaneswar city: HTTP 200, 1 matching Bhubaneswar station.

No live station claim was made for any location that did not return a city-matched provider observation.

## 11. Updated Problem Statement Alignment Assessment

### Estimated score: 64 / 100

| Category | Before Phase 2 | After Phase 2 |
|---|---:|---:|
| Core problem coverage | 20 | 21 |
| Functional requirement completeness | 15 | 17 |
| Real-world functionality and reliability | 12 | 15 |
| Target-user value and usability | 9 | 10 |
| Evidence, traceability and verification | 2 | 1 |
| **Total** | **58** | **64** |

The location-to-station workflow is materially stronger. Remaining alignment loss is primarily from the lack of a shared community/authentication backend and incomplete measured indoor/sensor integration.
