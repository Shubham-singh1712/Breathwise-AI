# PromptWars Challenge 6 — Problem Statement Alignment Audit

**Application:** BreatheWise / AeroShield  
**Audit date:** 2026-11-27  
**Audit type:** Independent, read-only implementation and runtime assessment  

> This audit does not modify source code or imply an official PromptWars score.

## 1. Executive Assessment

BreatheWise has substantial UI coverage and a functioning atmospheric telemetry fallback, but it does not fully satisfy the core PromptWars objective in verified, end-to-end form.

**Primary conclusion:** The application is strongest as an educational air-quality dashboard and weakest as a genuine CPCB-driven, personalized, community accountability platform.

Critical findings:

- The main live dashboard uses Open-Meteo rather than CPCB station observations.
- CPCB station endpoints were unavailable in the runtime environment because the provider response schema rejected the provider's `offset` value.
- The fallback AI recommendation engine gave unsafe advice for `Very Poor` CPCB-category AQI: it said outdoor activity was generally safe.
- Community initiatives and impact actions are primarily browser-local demonstrations.
- Several seeded station readings, organizations, and initiative records are not independently verifiable.
- No authentication or persistent server/database backend was found.

The supplied Challenge 6 screenshot was the only original challenge document located. No additional technical, evaluation, or scoring requirements were present.

## 2. Original Problem Statement Summary

The supplied Challenge 6 text states:

> Create a GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution. The application should suggest low-emission daily routines, indoor air-quality hacks, and sustainable alternatives tailored to their location and lifestyle, while clearly explaining the direct impact of their choices.

### Core problem

Enable people to understand and respond to severe urban air pollution with individualized, practical mitigation guidance.

### Target users

- Families
- Communities
- Individuals with location-specific and lifestyle-specific exposure concerns

### Intended outcomes

- Navigate severe winter smog and pollution episodes.
- Reduce exposure through daily routines.
- Improve indoor air protection.
- Adopt lower-emission alternatives.
- Understand the direct consequences of user choices.

### Explicit requirements

1. GenAI-powered assistant
2. Low-emission daily routines
3. Indoor air-quality hacks
4. Sustainable alternatives
5. Location tailoring
6. Lifestyle tailoring
7. Clear explanation of direct impact
8. Assistance for families and communities

### Constraints and limitations

No separate constraints or technical mandates were provided in the supplied statement.

### Expected evaluation expectations

No official PromptWars rubric or explicit evaluation expectations were supplied beyond the statement screenshot.

## 3. Requirement Traceability Matrix

| Requirement | Evidence in code | Implementation status | Verification status | Gap |
|---|---|---|---|---|
| GenAI-powered assistant | [aiService.ts](src/lib/services/aiService.ts:140), [recommendationService.ts](src/lib/services/recommendationService.ts:119), [AssistantSection.tsx](src/components/assistant/AssistantSection.tsx:80) | Partially implemented | Gemini key absent; fallback executed; no external key verified | AI is usable only through deterministic fallback or an unverified optional Gemini integration |
| Navigate severe winter smog | [LandingSection.tsx](src/components/landing/LandingSection.tsx:130), [mock-data.ts](src/lib/mock-data.ts:401) | UI only | Demonstration and live Open-Meteo paths verified; emergency scenario is simulated | Real CPCB smog monitoring was unavailable |
| Low-emission daily routines | [ActionPlanSection.tsx](src/components/action-plan/ActionPlanSection.tsx:75), [mock-data.ts](src/lib/mock-data.ts:401) | Fully implemented | Static rules verified in code; end-to-end user acceptance not performed | Recommendations do not dynamically use complete personal exposure factors |
| Indoor air-quality hacks | [IndoorQualitySection.tsx](src/components/indoor/IndoorQualitySection.tsx:30), [mock-data.ts](src/lib/mock-data.ts:510) | Partially implemented | UI and calculations reviewed | Ventilation estimates are multiplied from AQI, not measured from indoor sensors |
| Sustainable alternatives | [impactService.ts](src/lib/services/impactService.ts:1), [ActionPlanSection.tsx](src/components/action-plan/ActionPlanSection.tsx:75) | Partially implemented | Calculation logic reviewed | Impact estimates are local examples or user-entered assumptions |
| Location-tailored guidance | [page.tsx](src/app/page.tsx:97), [locations route](src/app/api/locations/route.ts:1) | Fully implemented | London and Delhi endpoints returned location-specific data | Hyperlocal localization is not demonstrated |
| Lifestyle-tailored guidance | [ProfileContext.tsx](src/components/profile/ProfileContext.tsx:10), [ProfileSection.tsx](src/components/profile/ProfileSection.tsx:1) | Partially implemented | Profile persistence reviewed | Fallback recommendations mostly apply commute and limited household factors |
| Clear explanation of direct impact | [impactService.ts](src/lib/services/impactService.ts:46), [ImpactSection.tsx](src/components/impact/ImpactSection.tsx:158) | Fully implemented | Calculation formula verified | It clearly distinguishes avoided CO2e estimates from measured AQI impact |
| Families and community assistance | [CommunitySection.tsx](src/components/community/CommunitySection.tsx:1), [communityService.ts](src/lib/services/communityService.ts:16) | UI only | Browser-local behavior reviewed | No real organizer, backend, coordination, or multi-user community service |
| Air-quality dashboard | [AirQualityDetailSection.tsx](src/components/air-quality/AirQualityDetailSection.tsx:1), [airQualityService.ts](src/lib/services/airQualityService.ts:36) | Fully implemented | Delhi and London live endpoints verified | Delhi is Open-Meteo/CAMS model data, not a CPCB station reading |
| CPCB data integration | [CpcbDataGovInProvider.ts](src/lib/services/providers/CpcbDataGovInProvider.ts:1), [stations route](src/app/api/air-quality/stations/route.ts:1) | Backend only | 503 and schema failure reproduced | API key absent and provider schema incompatible with returned `offset` string |
| Monitoring-station directory | [verifiedStations.ts](src/lib/data/verifiedStations.ts:48), [LandingSection.tsx](src/components/landing/LandingSection.tsx:178) | UI only | Static list reviewed; live station endpoints failed | Most entries are labeled live or verified despite not being runtime-verified |
| Interactive 3D Earth | [CinematicEarthNightGlobe.tsx](src/components/landing/CinematicEarthNightGlobe.tsx:1), [ThreeDPlanetGlobe.tsx](src/components/landing/ThreeDPlanetGlobe.tsx:1) | Fully implemented | Components reviewed; browser visual verification unavailable | Globe is a supporting visualization, not an evidence source |
| Personalized recommendations | [recommendationService.ts](src/lib/services/recommendationService.ts:40) | Partially implemented | Runtime fallback request reproduced | Fallback fails for CPCB severity categories |
| Daily action plans | [ActionPlanSection.tsx](src/components/action-plan/ActionPlanSection.tsx:75) | Partially implemented | Static and local-progress behavior reviewed | Plan uses fixed time and severity rules, not a forecast API |
| Indoor AQI features | [IndoorQualitySection.tsx](src/components/indoor/IndoorQualitySection.tsx:30) | UI only | Schedule reviewed | No indoor sensor or CO2/PM2.5 measurement integration |
| Environmental impact tracking | [ImpactSection.tsx](src/components/impact/ImpactSection.tsx:1), [impactService.ts](src/lib/services/impactService.ts:46) | Partially implemented | Formula and browser storage verified | “Actions completed” are local entries, including seeded examples |
| Community features | [CommunitySection.tsx](src/components/community/CommunitySection.tsx:1), [communityService.ts](src/lib/services/communityService.ts:84) | UI only | Membership persistence verified through code | Seeded initiatives and membership counters are browser-local |
| Authentication and profiles | [ProfileContext.tsx](src/components/profile/ProfileContext.tsx:10) | Backend only absent | No auth routes/models found | Profile is only localStorage; no user identity or server sync |
| Backend APIs | [src/app/api](src/app/api) | Partially implemented | Representative routes executed | CPCB routes fail; no database or auth APIs |
| Database and data models | [types.ts](src/lib/types.ts:1) | Not implemented | Repository search found no database implementation | Browser-local storage is not a shared database |
| External integrations | [AirQualityProvider.ts](src/lib/services/providers/AirQualityProvider.ts:33), [CpcbDataGovInProvider.ts](src/lib/services/providers/CpcbDataGovInProvider.ts:1) | Partially implemented | Open-Meteo verified; CPCB and Gemini unverified | Key dependencies are absent or failing |

## 4. Fully Implemented Requirements

- Low-emission daily routine UI and static action database.
- Location search and coordinate-based live telemetry retrieval.
- AQI dashboard, pollutant presentation, weather, and freshness.
- Lifestyle profile collection and browser persistence.
- Impact calculation with transparent avoided-emissions methodology.
- 3D globe and supporting visual workflows.
- Indoor guidance with filtering and sensor-dependent labels.
- Local action-completion tracking.
- Honest handling of missing pollutant values as `null`.

## 5. Partially Implemented Requirements

- AI assistant with actual environmental context.
- Personalized recommendations.
- CPCB/National AQI calculation.
- Daily action plans.
- Environmental impact tracking.
- Live station discovery.
- Community initiative management.
- Indoor air-quality guidance.

The strongest partially implemented feature is **live Open-Meteo environmental telemetry**. It is genuinely location-driven and exposes provenance and freshness.

## 6. Missing Requirements

Based strictly on the supplied statement:

- No verified shared community backend.
- No verified real CPCB station integration in the current deployment.
- No authenticated family or community identity.
- No persistent cross-device action or impact ledger.
- No measured indoor air-quality data.
- No verified, correctly operating personalized AI fallback under CPCB categories.
- No reliable end-to-end evidence that recommendations explain direct, measured impact.

Repository-wide search found no authentication, database, or server-side user profile implementation.

## 7. Unverified Claims and Functionality

- `CPCB CAAQMS Certified` is presented in the footer, but no certification evidence is implemented or linked.
- Several entries in [verifiedStations.ts](src/lib/data/verifiedStations.ts:48) are described as live, while their observations are static fallback values.
- Community entries claim “verified” organizers and real locations, but no verification source or external registry lookup exists.
- Gemini AI is optional and its key is absent in the runtime environment.
- CPCB provider integration is code-present but currently unusable at runtime.
- The London result was stale by 5.6 hours but displayed honestly through the freshness label.
- “Direct impact” estimates are avoided CO2e, not verified reductions in ambient AQI.

## 8. Real-World Functionality Findings

### A. Air Quality Intelligence

- Genuine Open-Meteo requests were verified for Delhi and London.
- The provider is Open-Meteo/CAMS atmospheric modeling, not a local CPCB station feed.
- AQI scales have explicit Indian, US EPA, and European category labeling.
- Observations are associated with requested coordinates.
- London observations were demonstrably stale and the freshness label was honest.
- CPCB station calls failed with HTTP 503.

### B. Location Intelligence

- Selecting Delhi and London changed requested coordinates and returned location-specific observations.
- There was no evidence of Delhi data appearing under London.
- Monitoring-station coordinates in static data should be treated as presentation data unless independently checked against current station listings.

### C. AI Intelligence

- AI context assembly sends location, AQI, dominant pollutant, pollutants, weather, forecast, and profile factors.
- The deterministic fallback applies AQI, vulnerability, commute, and purifier factors inconsistently.
- A runtime test with `Very Poor` AQI returned “Outdoor activity is generally safe.”
- Missing-key behavior was verified; Gemini behavior was not.

### D. Personal and Community Impact

- Committed mobility actions calculate deterministic avoided-emissions estimates.
- Estimates are clearly labeled as calculated estimates, not measured AQI reductions.
- Action, profile, membership, and community data are stored in browser `localStorage`.
- Seeded initiatives and participant counts are not shared or independently verified.

### E. User Experience

- Navigation exposes the core dashboard, AI assistant, action plan, indoor guidance, impact, community, and profile.
- The new-user experience is understandable enough to discover major workflows.
- Community and station workflows cannot be described as fully reliable until their provider and backend issues are resolved.

## 9. Problem Statement Alignment Score

## Estimated score: 46 / 100

This is an internal evaluator estimate, not an official PromptWars score.

| Category | Awarded | Maximum |
|---|---:|---:|
| Core problem coverage | 17 | 25 |
| Functional requirement completeness | 11 | 25 |
| Real-world functionality and reliability | 8 | 20 |
| Target-user value and usability | 8 | 15 |
| Evidence, traceability and verification | 2 | 15 |
| **Total** | **46** | **100** |

### Evidence Supporting the Score

#### Core problem coverage — 17/25

- The application covers pollution education, exposure reduction, commuting, indoor guidance, and impact explanation.
- Families and communities are represented in profiles and community sections.
- The principal gap is reliable real-time CPCB intelligence and a trustworthy core AI.

#### Functional requirement completeness — 11/25

- Daily plans, indoor plans, profile, impact, community, globe, and dashboards exist.
- Critical requirements remain partial or UI-only.
- The recommendation fallback was runtime-tested and unsafe for a CPCB `Very Poor` state.

#### Real-world functionality and reliability — 8/20

- Open-Meteo Delhi and London requests returned real HTTP 200 responses.
- London observations were correctly marked stale.
- Location-changing logic sent new coordinates and returned corresponding location names.
- CPCB station calls failed with HTTP 503.
- Live station data could not be verified.
- No Gemini key was configured.

#### Target-user value and usability — 8/15

- Navigation exposes dashboard, AI, plan, indoor, impact, community, and profile functions.
- Core workflows are discoverable.
- Static presentation and unsafe fallback behavior reduce practical value.
- Community and impact workflows do not represent real shared services.

#### Evidence and traceability — 2/15

- Code is traceable and generally transparent.
- Runtime evidence disproved several claims or exposed missing integrations.
- No official requirements, database evidence, authenticated testing, or external verification sources were supplied.

## 10. Prioritized Improvement Plan

### P0 — Fix fallback recommendations for every AQI scale

- **Missing:** `Very Poor`, `Poor`, and some other CPCB categories are absent from the fallback severity condition.
- **Why it matters:** It can tell users to proceed with outdoor activity during dangerous air quality.
- **Requirement:** GenAI assistant, family safety, direct guidance.
- **Files:** [recommendationService.ts](src/lib/services/recommendationService.ts:51)
- **Verification:** Test every CPCB and US EPA category without Gemini and assert that avoidance advice is returned for `Very Poor`, `Severe`, and `Hazardous`.

### P0 — Obtain or document a working CPCB data source

- **Missing:** Production-ready data.gov.in credentials and a schema matching the provider response.
- **Why it matters:** The main CPCB directory and nearest-station workflows do not work.
- **Requirement:** Air-quality intelligence and winter smog navigation.
- **Files:** [CpcbDataGovInProvider.ts](src/lib/services/providers/CpcbDataGovInProvider.ts:249), [.env.example](.env.example:1)
- **Verification:** Reproduce a successful stations response using a valid key and compare station timestamps and values with data.gov.in.

### P1 — Prevent static station records from appearing live

- **Missing:** Clear provenance for every static or illustrative station.
- **Why it matters:** Static AQI can be mistaken for genuine observation.
- **Requirement:** CPCB monitoring and location intelligence.
- **Files:** [verifiedStations.ts](src/lib/data/verifiedStations.ts:48), [LandingSection.tsx](src/components/landing/LandingSection.tsx:178)
- **Verification:** Assert that every station record has a visible source and that fallback records cannot use `live_cpcb`.

### P1 — Make stale and unavailable data block unsafe recommendations

- **Missing:** Recommendations should explicitly degrade or stop when data is stale or pollutant measurements are unavailable.
- **Why it matters:** Decisions may be based on observations several hours old.
- **Requirement:** AI assistant and safety guidance.
- **Files:** [aiService.ts](src/lib/services/aiService.ts:88), [recommendationService.ts](src/lib/services/recommendationService.ts:40)
- **Verification:** Test old, unavailable, and partial telemetry responses.

### P1 — Integrate a genuinely shared backend for profiles and community

- **Missing:** Authentication, database, user IDs, and server-authoritative community records.
- **Why it matters:** Community and impact features remain isolated on a browser.
- **Requirement:** Families and communities.
- **Files:** [ProfileContext.tsx](src/components/profile/ProfileContext.tsx:10), [communityService.ts](src/lib/services/communityService.ts:84)
- **Verification:** Create and join an initiative from two devices and confirm shared state.

### P1 — Replace demo community claims with verifiable records

- **Missing:** External verification sources and live organizer information.
- **Why it matters:** “Verified” cannot currently be independently validated.
- **Requirement:** Community feature credibility.
- **Files:** [communityService.ts](src/lib/services/communityService.ts:16)
- **Verification:** Require URLs or registry identifiers for each initiative.

### P1 — Distinguish model data, ground observations, and demonstration scenarios

- **Missing:** A universally consistent provider provenance display.
- **Why it matters:** Open-Meteo model/CAMS data and CPCB ground observations have different uncertainty and use cases.
- **Requirement:** Air-quality intelligence.
- **Files:** [AirQualityProvider.ts](src/lib/services/providers/AirQualityProvider.ts:160), [StatusBanner.tsx](src/components/common/StatusBanner.tsx:1)
- **Verification:** Test each provenance state and confirm it is visible on every dashboard.

### P2 — Add true indoor sensor support or clarify estimated indoor conditions

- **Missing:** Indoor PM2.5, CO2, and ventilation measurements.
- **Why it matters:** Ventilation schedules are currently calculated estimates, not measured suitability.
- **Requirement:** Indoor air-quality hacks.
- **Files:** [IndoorQualitySection.tsx](src/components/indoor/IndoorQualitySection.tsx:30)
- **Verification:** Add simulated sensors and compare schedule updates against indoor readings.

### P2 — Add end-to-end AI validation and fallback tests

- **Missing:** Automated tests for Gemini success, malformed output, missing key, stale data, and partial pollutant data.
- **Requirement:** GenAI assistant reliability.
- **Files:** [aiService.ts](src/lib/services/aiService.ts:140), [recommendationService.ts](src/lib/services/recommendationService.ts:119)
- **Verification:** Add API and unit tests covering all branches.

### P3 — Remove or clarify redundant 3D complexity

- **Missing:** No missing requirement; complexity should be secondary to correct data.
- **Why it matters:** It consumes attention and may suggest geographic monitoring that does not exist.
- **Requirement:** Usability and evidence clarity.
- **Files:** [CinematicEarthNightGlobe.tsx](src/components/landing/CinematicEarthNightGlobe.tsx:1)
- **Verification:** Run core-task usability testing with and without the globe as the primary entry point.

## 11. Recommended Implementation Order

1. Fix the unsafe AI fallback logic.
2. Repair and verify CPCB provider integration.
3. Correct station provenance and stale-data handling.
4. Add server-side authentication and database persistence.
5. Replace seeded community data with verified or clearly labeled records.
6. Integrate measured indoor sensor data or remove implied measurement claims.
7. Expand automated recommendation and provider tests.
8. Add cross-device community and impact verification.
9. Retain the 3D globe only as a secondary visualization.

## 12. Top 10 Improvements Ranked

1. P0 — Fix unsafe recommendation fallback.
2. P0 — Restore and verify CPCB station integration.
3. P1 — Add stale/partial-data safeguards.
4. P1 — Remove false live provenance from static stations.
5. P1 — Build shared profile/community backend.
6. P1 — Replace unverifiable community claims.
7. P1 — Clarify model, station, and demonstration provenance.
8. P2 — Add indoor sensor support or expose estimation limitations.
9. P2 — Add automated AI/provider tests.
10. P3 — Reduce globe complexity or clarify its illustrative role.

## 13. Final Evaluator Verdict

BreatheWise is visually complete and has thoughtful environmental framing, transparent impact calculations, and a functioning Open-Meteo-based live telemetry path. However, it should not yet be considered a verified CPCB or GenAI urban air-quality assistant.

The principal reasons for losing PromptWars alignment marks are the unverified CPCB workflow, unsafe fallback recommendation behavior, simulated station/community records presented as real verification, and lack of persistent shared-community infrastructure.

## Final Answer

**If PromptWars evaluated BreatheWise in its current state, what are the strongest reasons it would lose Problem Statement Alignment marks?**

1. It does not provide a verified, working CPCB/monitoring-station workflow.
2. Its core fallback AI gives unsafe recommendations for CPCB `Very Poor` air quality.
3. Its main live readings are Open-Meteo model telemetry rather than confirmed local CPCB observations.
4. Community and impact features are browser-local demos, not real shared functionality.
5. Several station and community records remain unverified despite “verified” or “live” presentation.
6. Indoor recommendations rely on estimated schedules rather than real indoor sensor data.
7. Lifestyle personalization is incomplete in the fallback recommendation engine.
8. No persistent authentication, database, or cross-user backend was implemented.
9. Stale and unavailable data are handled inconsistently across specialized features.
10. The application cannot demonstrate every core promise end to end in the current environment.
