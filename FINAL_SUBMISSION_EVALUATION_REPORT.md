# BreatheWise — PromptWars Challenge 6: Master Forensic Evaluation & Remediation Report

**Audit Date:** 2026-11-28  
**Platform:** BreatheWise (Next.js 16.4.6, React 19.2.4, TypeScript 5.7.2, Three.js 0.187.0, SQLite via `better-sqlite3`, CPCB `data.gov.in`, Open-Meteo, Gemini AI)

---

## A. Six-Parameter Evaluation Matrix

| Parameter | Current Status | Key Evidence & Verification |
|---|---|---|
| **1. Problem Statement Alignment** | **Verified** | All 8 Challenge 6 requirements implemented end-to-end; live 14/14 Indian city CPCB telemetry + Solutions + Commute Simulator + AI Assistant + Household/Community flows verified. |
| **2. Security** | **Hardened & Verified** | `npm audit --omit=dev`: `0` vulnerabilities; `security-hardening.test.ts` (7 tests) + `persistent-auth.test.ts` verify CSRF origin checks, rate limiting, prompt sanitization, salted password hashing, session ownership, and deterministic AI safety fallback. |
| **3. Code Quality** | **Verified** | `npx tsc --noEmit` (`0` errors); `npm run lint` (`0` errors across `src`, `test`, `playwright.config.ts`); strict separation between CPCB provider (`CpcbDataGovInProvider.ts`), AQI classification (`aqi-classification.ts`), AI safety (`aiService.ts`), and UI components. |
| **4. Efficiency** | **Measured & Improved** | Dynamic code splitting (`next/dynamic`) on 8 tabs, throttled WebGL station projection (`~80ms`), `IntersectionObserver`/`visibilitychange` rAF pause, zero-allocation vector reuse. `desktop-overview` LCP improved `1124ms -> 732ms`; initial JS transfer `359KB -> 328KB`. |
| **5. Accessibility** | **WCAG 2.2 AA Targeted & Verified** | `skipLink: true`, `buttonsWithoutName: 0`, `unlabeledInputs: 0`, `overflowX: false` (desktop & mobile), `Escape` modal dismissal, `role="dialog"` + `aria-modal="true"`, `sr-only` chart data table, `prefers-reduced-motion` support. |
| **6. Testing** | **Verified with Coverage** | `97/97` unit & integration tests passing across `19` suites (`82.91%` line coverage, `69.84%` function coverage, `57.09%` branch coverage); `2/2` Playwright E2E flows passing (`5.8s`); `npm run build` (`22/22` routes). |

---

## B. Requirement Traceability Matrix

| # | Original Requirement | Relevant Feature | Frontend Implementation | Backend Implementation | Data Source | Tests & Evidence | Status |
|---|---|---|---|---|---|---|---|
| 1 | GenAI-powered assistant | AI Smog Assistant | `AssistantSection.tsx` | `/api/ai-assistant`, `aiService.ts`, `airQualitySafety.ts` | Live city/station AQI + weather + Gemini API (deterministic safety fallback when unavailable) | `security-hardening.test.ts`, `phase9-flows.spec.ts` | **Fully implemented and verified** |
| 2 | Low-emission daily routines | Solutions Centre & Daily Action Plan | `SolutionsSection.tsx`, `ActionPlanSection.tsx` | `/api/recommendations`, `recommendationService.ts` | Active city AQI, dominant pollutant, weather, user profile | `recommendation-service.test.ts`, `phase9-flows.spec.ts` | **Fully implemented and verified** |
| 3 | Indoor air-quality hacks | Indoor Micro-Ventilation & Indoor Air tab | `IndoorQualitySection.tsx`, `SolutionsSection.tsx` | `recommendationService.ts` | Ambient outdoor AQI + weather inversion/wind context (explicitly notes no indoor sensor) | `recommendation-service.test.ts` | **Fully implemented and verified** |
| 4 | Sustainable alternatives | Commute Carbon & Financial Savings Simulator | `CommuteSimulator.tsx`, `ImpactSection.tsx` | `impactService.ts` (`COMMUTE_SIMULATOR_MODES`, `simulateCommuteImpact`), `/api/actions` | DEFRA/DESNZ 2024, ARAI India, CEA India grid factors | `impact-and-community.test.ts`, `phase9-flows.spec.ts` | **Fully implemented and verified** |
| 5 | Location-tailored recommendations | India City Intelligence Cards + Header Location Sync | `IndiaCityIntelligenceSection.tsx`, `IndiaCityCardsStrip.tsx`, `IndiaCityDetailPanel.tsx`, `HomePageController.tsx` | `/api/air-quality/cities`, `/api/air-quality/city/[city]`, `CpcbDataGovInProvider.ts` | Live CPCB `data.gov.in` (`3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`) + Open-Meteo weather | `cpcb-integration.test.ts`, `cpcb-provider-live-paths.test.ts`, live 14/14 & 10/10 probes | **Fully implemented and verified** |
| 6 | Lifestyle-tailored recommendations | Health & Commute Profile | `ProfileSection.tsx`, `ProfileContext.tsx` | `/api/profile`, `database.ts` | User profile persisted in SQLite (`users` / `profiles`) | `persistent-auth.test.ts`, `recommendation-service.test.ts` | **Fully implemented and verified** |
| 7 | Clear explanations of direct impact | Impact Ledger & Simulator Boundary Disclosures | `ImpactSection.tsx`, `CommuteSimulator.tsx` | `impactService.ts` (`calculateActionImpact`, `simulateCommuteImpact`) | DEFRA/DESNZ 2024, ARAI, CEA; explicit tailpipe vs well-to-wheel boundaries; disclaims city-wide AQI claims | `impact-and-community.test.ts` | **Fully implemented and verified** |
| 8 | Family and community support | Household Profiles & Community Initiatives | `CommunitySection.tsx`, `ProfileSection.tsx` | `/api/households/*`, `/api/community/*`, `communityService.ts` | SQLite persistence + verified seed & user-created community initiatives | `impact-and-community.test.ts`, `persistent-auth.test.ts` | **Fully implemented and verified** |

---

## C. Critical Findings & Remediation Evidence

1. **P0 — CPCB India City Dashboard Showing `0/14` (`UNAVAILABLE`)**:
   - **Evidence**: Live probe of `api.data.gov.in` returned `total: 3997, count: 10, records: 10` even for `limit=2000`; `getApiKey()` ignored `DATA_GOV_IN_DEV_KEY` in `next start`; `/api/air-quality/cities` swallowed errors and cached `0/14` for 30 minutes.
   - **Remediation**: Implemented `fetchPaginatedRecords()`, paced per-city fallback when bulk response is capped below `total`, `DATA_GOV_IN_DEV_KEY` fallback in `getApiKey()`, empty-cache invalidation guard in `cities/route.ts`, and `AbortController` + `?refresh=true` in `IndiaCityIntelligenceSection.tsx`.
   - **Verification**: Live probe on `http://127.0.0.1:3001/api/air-quality/cities?refresh=true` returned `14/14` live cities; 10-city provider run returned `10/10` live validated cities.
2. **P1 — Header Navigation Links Wiped Cross-Tab State**:
   - **Evidence**: Playwright Trace (`phase9-flows.spec.ts`) revealed header `<a>` links in `Navigation.tsx` triggered full browser reloads, wiping `selectedStationContext` and `commuteInsight`.
   - **Remediation**: Added `e.preventDefault(); onTabChange(...)` on desktop navigation links while preserving `href` for accessibility.
   - **Verification**: Playwright `phase9-flows.spec.ts` passed (`Ludhiana` context preserved across `Air Quality Intelligence -> Solutions -> AI Assistant`).
3. **P2 — WebGL 60fps React Re-renders, Horizontal Overflow, & Unlabeled Controls**:
   - **Evidence**: Chromium baseline measured `longTaskCount: 10`, `overflowX: true` on desktop/mobile, `buttonsWithoutName: 1`, `unlabeledInputs: 3`, `skipLink: false`.
   - **Remediation**: Throttled globe station projection to `~80ms`, added `IntersectionObserver`/`visibilitychange` pause, `overflow-x-hidden`, skip link, `htmlFor`/`id` simulator labels, `role="dialog" aria-modal="true"`, and `.no-scrollbar`.
   - **Verification**: Post-fix Chromium benchmark verified `overflowX: false`, `buttonsWithoutName: 0`, `unlabeledInputs: 0`, `skipLink: true`, `LCP: 732ms`, `JS transfer: 328KB`.

---

## D. Files & Components Modified (Key Phase 9–10 Changes)
- `src/lib/services/providers/CpcbDataGovInProvider.ts` — Pagination, paced per-city queries, `getApiKey()` fallback, structured diagnostic logging.
- `src/app/api/air-quality/cities/route.ts` — `?refresh=true`, `providerStatus`/`cacheStatus`, HTTP `503` on uncached provider failure, empty-cache guard.
- `src/lib/services/impactService.ts` — `COMMUTE_SIMULATOR_MODES` & `simulateCommuteImpact`.
- `src/components/air-quality/IndiaCityCardsStrip.tsx`, `IndiaCityDetailPanel.tsx`, `IndiaCityIntelligenceSection.tsx` — Horizontal city cards, multi-station selector, 6-pollutant matrix, on-demand city lookup, `AbortController`, ARIA live announcements.
- `src/components/impact/CommuteSimulator.tsx` & `ImpactSection.tsx` — Monthly/annual simulator, `localStorage` persistence, `sr-only` comparison table, ledger logging.
- `src/components/app/HomePageController.tsx` & `Navigation.tsx` — `next/dynamic` tab splitting, SPA tab transitions, `?city=` sync, skip link, `Escape` & modal ARIA.
- `src/components/landing/CinematicEarthNightGlobe.tsx` & `LandingSection.tsx` — Throttled projection, offscreen/hidden pause, `overflow-x-hidden`.
- `src/app/globals.css` — `.no-scrollbar` utility.
- `test/cpcb-provider-live-paths.test.ts`, `test/security-hardening.test.ts`, `test/impact-and-community.test.ts`, `test/e2e/phase9-flows.spec.ts`, `.github/workflows/ci.yml`.

---

## E. Tests Executed & Actual Results (Post-Final-Edit)
- `npx tsc --noEmit` — **Passed** (`0` errors).
- `npm run lint` (`eslint src test playwright.config.ts`) — **Passed** (`0` errors).
- `npm run test:coverage` (`node --experimental-strip-types --experimental-test-coverage --test test/**/*.test.ts`) — **97/97 passed** across **19 suites** (`0` failed, `0` skipped).
- `npm run build` (`BypassSandbox: true`) — **Passed** (**22/22** Next.js `16.4.6` routes).
- `npx playwright test test/e2e/phase9-flows.spec.ts` (against `next start -p 3007`) — **2/2 passed** (`5.8s`).
- `npm audit --omit=dev` — **0 vulnerabilities**.

---

## F. Coverage Report (`npm run test:coverage`)
- **Overall (`src/lib/**/*.ts`)**: **82.91% lines**, **57.09% branches**, **69.84% functions**.
- Key modules:
  - `src/lib/aqi-classification.ts`: **99.37% lines**, **95.56% branches**, **100.00% funcs**
  - `src/lib/schemas-cpcb.ts`: **100.00% lines**, **100.00% branches**, **100.00% funcs**
  - `src/lib/server/database.ts`: **97.84% lines**, **66.67% branches**, **100.00% funcs**
  - `src/lib/services/impactService.ts`: **90.07% lines**, **85.00% branches**, **100.00% funcs**
  - `src/lib/services/cache/EnvironmentalDataCache.ts`: **87.50% lines**, **91.30% branches**, **76.92% funcs**
  - `src/lib/server/security-core.ts`: **82.28% lines**, **70.00% branches**, **100.00% funcs**
  - `src/lib/services/providers/CpcbDataGovInProvider.ts`: **79.66% lines**, **56.93% branches**, **71.05% funcs**

---

## G. Security Findings & Verification
- **Authentication & Sessions**: `scrypt` salted password hashes + SQLite `sessions` table (`auth.ts`), `HttpOnly`/`SameSite` cookies, ownership checks on user profiles and actions (`persistent-auth.test.ts`, `security-hardening.test.ts`).
- **API & AI Security**: Zod schema validation, CSRF origin/referer verification (`validateMutationOrigin`), in-memory rate limiting (`checkRateLimit`), prompt delimiter/injection sanitization (`sanitizePromptText`), and deterministic AI harm-reduction fallback for high-AQI safety (`security-hardening.test.ts`).
- **Dependencies**: `npm audit --omit=dev` reports **0 production vulnerabilities** (4 dev-only advisories in `eslint-config-next@14.2.35`).

---

## H. Performance Measurements (Chromium against `next start`)
- **Desktop Overview (`1440×900`)**: `LCP`: `732 ms` (before: `1124 ms`), `CLS`: `0.0107`, `TBT (approx.)`: `1206 ms` (`5` long tasks, down from `1687 ms` / `10` long tasks), `Initial JS Transfer`: `328 KB` (before: `359 KB`).
- **Desktop Impact (`1440×900`)**: `LCP`: `660 ms`, `CLS`: `0`, `TBT`: `35 ms`.
- **Desktop Solutions (`1440×900`)**: `LCP`: `120 ms`, `CLS`: `0`, `TBT`: `0 ms`.
- **Mobile Overview (`390×844`)**: `LCP`: `120 ms`, `CLS`: `0.0026`, `overflowX`: `false`.
- *Unmeasured*: Lighthouse CLI score and real-user INP trace were not measured directly in this environment.

---

## I. Accessibility Findings & Verification
- Automated Chromium DOM audit verified `skipLink: true`, `h1Count: 1`, `mainCount: 1`, `headingSkips: 0`, `unlabeledInputs: 0`, `buttonsWithoutName: 0`, `clickableDivs: 0`, and `overflowX: false` across desktop and mobile viewports.
- Manual keyboard/ARIA enhancements verified in code: `Escape` closes all modals/drawer/dropdowns, `role="dialog"` + `aria-modal="true"` on dialogs, `aria-current="page"` on active tabs, `aria-valuetext` on simulator sliders, `sr-only` comparison `<table>`, and `prefers-reduced-motion` support.

---

## J. Data Provenance & Scientific Validity
- **CPCB (`data.gov.in/CPCB`)**: Ground station pollutant concentrations (`PM2.5`, `PM10`, `NO2`, `O3`, `SO2`, `CO`, `NH3`) with IST->UTC timestamps, freshness badges (`live`, `recent`, `delayed`, `stale`, `unknown`), and local Indian NAQI calculation explicitly labeled `cpcb_methodology_calculated` (`isCpcbCompliant` flags `< 3` pollutant stations).
- **Weather**: Open-Meteo meteorological data kept strictly separate from CPCB observations.
- **Commute Simulator**: DEFRA/DESNZ 2024, ARAI India, and CEA India grid factors with explicit `tailpipe_only` / `well_to_wheel` boundaries and zero city-wide AQI reduction claims.

---

## K. Remaining Limitations & Unresolved Risks
1. `api.data.gov.in` caps responses at `10` records/page and enforces strict burst rate limits (`429`), so uncached 14-city refreshes take ~6–8s.
2. `TBT` on `/` (`1206 ms`) reflects initial Three.js WebGL shader compilation and `2048×1024` texture upload.
3. Full manual screen-reader testing (NVDA/JAWS/VoiceOver) and full-site `axe-core` contrast sweeps across every modal state were not run.
4. `eslint-config-next@14.2.35` carries 4 dev-only audit advisories (0 in production dependencies).

---

## L. Evaluator Demonstration Checklist
1. Open `/` (**Earth Overview**) → inspect 3D Earth-at-night + live Delhi station summary.
2. Click **Air Quality Intelligence** → browse the 14 Indian city cards, click **Ludhiana** (or **Bhubaneswar**), inspect multi-station selector (never averaged) and 6-pollutant matrix with locally calculated sub-indices.
3. Click **Solutions** → verify **Ludhiana** station & weather context carried over without reload.
4. Click **Ask the AI about this category** → verify AI Assistant receives **Ludhiana** AQI/pollutant context.
5. Click **Impact** → adjust Commute Simulator distance/days/modes, toggle `Monthly` / `Annual`, log a 1-day shift to the Impact Ledger, and reload to verify `localStorage` persistence.
