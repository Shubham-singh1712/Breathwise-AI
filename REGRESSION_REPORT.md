# Regression Report — BreatheWise

## 1. Verification Commands Executed After Final Edits

| Verification Gate | Command | Outcome |
|---|---|---|
| TypeScript Strict Check | `npx tsc --noEmit` | Pass (0 errors) |
| ESLint Check | `npm run lint` | Pass (0 errors/warnings) |
| Unit / Integration / Security Suite | `node --experimental-strip-types --test test/**/*.test.ts` | Pass (89 / 89 tests, 17 suites) |
| Production Build | `npm run build` | Pass (22 / 22 pages & API routes compiled) |

## 2. Functionality Verified & Regressions Found/Fixed
- **TypeScript narrowing regression caught & fixed during Phase 7**: Updating `aiService.ts` `buildForecastTrend` initially caused `TS2339: Property 'aqi' does not exist on type 'HourlyForecastPoint'`; fixed by narrowing with `'aqi' in pt`.
- **Prompt sanitization order bug caught & fixed during Phase 7**: Running `sanitizePromptText` control-character replacement before multiline `---` stripping prevented `---` removal; fixed by stripping markdown/delimiter patterns globally before whitespace normalization.
- **Test assumption mismatch fixed**: Updated `test/security-hardening.test.ts` to test fresh Very Poor AQI telemetry explicitly (since `DEMO_CITIES['delhi-winter-smog']` intentionally triggers stale-reading safety warnings when its timestamp is >12h old).
- **Existing features preserved**: CPCB NAQI engine, `EnvironmentalDataCache`, SQLite auth/sessions/actions/households/community routes, AI deterministic safety fallback, and Three.js Earth-at-night + clouds + atmosphere rendering all compile and pass regression checks.
