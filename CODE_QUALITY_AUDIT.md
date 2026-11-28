# Code Quality Audit — BreatheWise

## 1. Baseline & Final Verification Summary

| Check | Baseline Result | Post-Remediation Result |
|---|---|---|
| `npx tsc --noEmit` | Exit 0 (0 errors) | Exit 0 (0 errors, `strict: true` preserved) |
| `npm run lint` | Exit 0 (0 errors/warnings) | Exit 0 (0 errors/warnings) |
| `npm run build` | Exit 0 (22/22 pages/routes) | Exit 0 (22/22 pages/routes, 5.1s compile, 8.2s TS) |

## 2. Initial Findings & Remediations

### 2.1 Unsafe `any` Types & Discriminated-Union Narrowing (Medium)
- **Findings**:
  - `src/components/action-plan/ActionPlanSection.tsx` (lines 43–44): `.filter((action: any) => ...)` and `.map((action: any) => ...)`.
  - `src/components/community/CommunitySection.tsx` (line 284): `e.target.value as any`.
  - `src/components/impact/ImpactSection.tsx` (line 329): `e.target.value as any`.
  - `src/components/landing/InteractiveGlobe.tsx` (line 225): `(station: any) => ...`.
  - `src/components/landing/LandingSection.tsx` (line 28): `onNavigateTab: (tab: any) => void`.
  - `src/lib/services/aiService.ts` (lines 39–40): `(pt as any).timeDisplay` / `(pt as any).usAqi`.
- **Fixes Applied**:
  - Typed `ActionPlanSection.tsx` API payload with `UserActionRecord[]`.
  - Replaced `as any` in `CommunitySection.tsx` and `ImpactSection.tsx` with explicit string-literal unions.
  - Typed `InteractiveGlobe.tsx` callback with `CpcbStation` and `LandingSection.tsx` `onNavigateTab` with `ActiveTab`.
  - Narrowed `HourlyForecastPoint | { time: string; aqi: number; pm25: number | null; severity: string }` in `aiService.ts` using `'aqi' in pt` and `'timeDisplay' in pt`.

### 2.2 Error Handling & Information Disclosure (Medium)
- **Findings**:
  - `src/app/api/air-quality/route.ts` and `src/app/api/locations/route.ts` returned raw `error.message` on HTTP 500 responses.
- **Fixes Applied**:
  - Removed raw `error.message` exposure from client 500 JSON payloads, returning consistent generic error strings.

### 2.3 Architecture & Resource Management
- **Findings**:
  - `src/lib/server/security-core.ts`: `attemptStore` in-memory `Map` had no eviction or size bound, risking unbounded growth under high cardinality key churn.
  - `src/lib/services/cache/EnvironmentalDataCache.ts`: already implements bounded TTL + SWR (`getOrFetch`) and periodic cleanup (`setInterval(...).unref?.()`).
  - `src/components/landing/CinematicEarthNightGlobe.tsx`: properly disposes geometries, shader materials, textures, `ResizeObserver`, and `requestAnimationFrame` on unmount, and respects `prefers-reduced-motion`.
- **Fixes Applied**:
  - Added `pruneAttemptStore` and `MAX_RATE_LIMIT_ENTRIES = 5000` in `src/lib/server/security-core.ts`.

## 3. Remaining Known Issues / Technical Debt
- `src/app/api/recommendations/route.ts` and `src/app/api/ai-assistant/route.ts` use `passthrough()` on the `airQuality` sub-object to avoid breaking callers with extra telemetry fields; strict nested pollutant schema validation can be added in a future release.
- `CpcbDataGovInProvider` and `airQualityService` retain `envCache` in-memory per-process caching, which is appropriate for single-instance Node deployment; multi-instance deployments should back `EnvironmentalDataCache` with Redis.
