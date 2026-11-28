# BreatheWise Requirement Traceability

| Challenge requirement | Implementation | Code location | Verification | Remaining gap |
|---|---|---|---|---|
| GenAI-powered assistant | Gemini integration plus deterministic fallback and model-output safety overlay | `src/lib/services/aiService.ts`, `src/lib/services/recommendationService.ts` | Unit tests cover missing key, invalid response and category safety; Gemini live key was unavailable | Live Gemini response quality is unverified |
| Low-emission daily routines | Severity and profile-aware action plan, persistent completion | `src/components/action-plan/ActionPlanSection.tsx`, `src/app/api/actions/route.ts` | Server action persistence and unit tests | Route scheduling is still partly static rather than forecast optimized |
| Indoor air-quality hacks | Ventilation and purification guidance with explicit estimation disclaimer | `src/components/indoor/IndoorQualitySection.tsx`, `src/lib/mock-data.ts` | UI and unit behavior reviewed | No real indoor sensor |
| Sustainable alternatives | Transport, remote-work and trip-chaining actions with impact calculations | `src/lib/mock-data.ts`, `src/lib/services/impactService.ts` | Impact and recommendation tests | Benefits remain estimates, not measurements |
| Location-tailored recommendations | Selected location data, CPCB city station discovery and location identity guards | `src/app/page.tsx`, `src/lib/services/providers/LocationService.ts`, `src/app/api/air-quality/city/[city]/route.ts` | Live Delhi, Ludhiana and Bhubaneswar routes returned city-matched stations | No browser automation of rapid visual switching |
| Lifestyle-tailored recommendations | Profile, household, commute, exposure and purifier preferences | `src/components/profile/ProfileContext.tsx`, `src/lib/services/airQualitySafety.ts` | Profile API cross-session test; deterministic profile tests | Work/school schedules and detailed household members are limited |
| Clear direct impact explanations | Emission-factor calculations with formulas, sources and limitations | `src/lib/services/impactService.ts`, `src/components/impact/ImpactSection.tsx` | Calculation unit tests | No measured city-AQI impact claim |
| Assistance for families and communities | Accounts, profiles, households, invitations, initiatives, memberships and participation APIs | `src/lib/server/database.ts`, `src/app/api/households`, `src/app/api/community` | Registration/community smoke tests, cross-session profile test and Playwright checks | Live household UI/browser authorization workflows should receive additional automation |

## Persistent user workflows

- Account registration: `src/app/api/auth/register/route.ts`
- Login/logout: `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`
- Profile: `src/app/api/profile/route.ts`
- Actions: `src/app/api/actions/route.ts`
- Households: `src/app/api/households/route.ts`
- Communities: `src/app/api/community/initiatives/route.ts`
- Membership: `src/app/api/community/membership/route.ts`
- Participation: `src/app/api/community/participation/route.ts`
