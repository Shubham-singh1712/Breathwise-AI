# BreatheWise Implementation Report

## Scope

This report records implementation of the PromptWars comprehensive correction. It uses only observed code, commands, API responses, test results, and explicitly identified limitations.

## Core fixes

### AI safety

- Centralized scale-aware safety handling in `src/lib/services/airQualitySafety.ts`.
- Added deterministic exposure rules for CPCB, US EPA, and European AQI categories.
- Added stale/missing/demonstration safeguards.
- Added model-result post-validation in `src/lib/services/recommendationService.ts`.
- AI context remains location, observation, pollutant, weather, forecast, and profile based.

### CPCB and location integrity

- Corrected data.gov.in pagination field types in `src/lib/schemas-cpcb.ts`.
- Verified live Delhi, Ludhiana, and Bhubaneswar city station responses through Next.js routes.
- Added city/state-safe station filtering and alternative-nearby station labeling.
- Preserved provider observation and retrieval timestamps.
- Static records are no longer used as live globe markers.
- Cache keys include provider, location, station/coordinate, AQI scale, and relevant parameters.

### Persistent authentication and storage

- Added SQLite database in `src/lib/server/database.ts`.
- Added users, sessions, profiles, actions, impacts, households, initiatives, memberships and participation.
- Added scrypt password hashing and HTTP-only session cookies.
- Added registration, login, logout, current-user and protected profile/action APIs.
- Profile, action, impact, household and community UI flows now use server APIs when signed in.
- Unsigned users can still use browser-local demo preferences and actions, clearly outside cross-device persistence.

### Community provenance

- Seeded local-only community behavior is no longer used by the server-backed community UI.
- New initiatives are persisted as `community-proposed`.
- Membership and participation require authentication.
- Participant counts come from database memberships, not fabricated totals.
- A logged-out user cannot create or join initiatives.

### Indoor guidance

- Indoor copy now states that indoor PM2.5 and CO2 are not measured without a sensor.
- Ventilation windows remain explicitly estimation-based.
- No fabricated indoor sensor readings were added.

### Household and community authorization

- Household invitations and acceptance APIs added.
- Owner/admin-only household invitations are enforced.
- Community initiatives have organizer role and organizer-only deletion.
- Duplicate community participation is blocked server-side.
- Action deletion and update APIs restrict records to the authenticated owner.

## Files changed

- `src/lib/server/database.ts`
- `src/lib/server/auth.ts`
- `src/app/api/auth/*`
- `src/app/api/profile/route.ts`
- `src/app/api/actions/route.ts`
- `src/app/api/households/route.ts`
- `src/app/api/community/*`
- `src/components/profile/ProfileContext.tsx`
- `src/components/profile/ProfileSection.tsx`
- `src/components/community/CommunitySection.tsx`
- `src/components/impact/ImpactSection.tsx`
- `src/components/action-plan/ActionPlanSection.tsx`
- `src/components/indoor/IndoorQualitySection.tsx`
- `src/lib/services/airQualitySafety.ts`
- `src/lib/services/recommendationService.ts`
- `src/lib/services/providers/LocationService.ts`
- `src/lib/services/providers/CpcbDataGovInProvider.ts`
- `src/lib/services/airQualityService.ts`
- `src/components/landing/LandingSection.tsx`
- `src/components/landing/InteractiveGlobe.tsx`
- `src/components/landing/CinematicEarthNightGlobe.tsx`
- `test/persistent-auth.test.ts`

## Verification

- `npx tsc --noEmit`: passed after clearing stale `.next` types.
- `npm test`: 80 passed, 0 failed.
- `npm run lint`: completed with 2 React hook dependency warnings and no errors.
- `npm run build`: passed and generated all API routes.
- Live registration/profile/action/community smoke test: passed.
- Cross-session login/profile persistence: passed.
- Unauthenticated profile access: blocked with 401.
- Delhi city CPCB route: HTTP 200, 7 city-matched stations.
- Ludhiana CPCB route: HTTP 200, 1 city-matched station.
- Bhubaneswar CPCB route: HTTP 200, 1 city-matched station.

## Remaining limitations

- Gemini credentials were not available for live external-model verification.
- No genuine indoor sensor integration or hardware was available.
- Browser automation for rapid visual switching was not performed.
- Community households do not include a member-invitation API yet.
- A production deployment must configure persistent storage and cookie security appropriately.
