# BreatheWise — Earth Intelligence & Urban Air Quality Assistant

BreatheWise is an environmental intelligence web application built with Next.js (App Router), React, TypeScript, Three.js, and SQLite. It pairs real-time Indian CPCB ground station telemetry (`data.gov.in`) and Open-Meteo atmospheric/weather feeds with a grounded GenAI assistant, low-emission daily routines, indoor micro-ventilation guidance, a commute emissions simulator, and household/community coordination.

---

## Architecture

### High-Level Flow

1. **Client Workspace (`src/components/app/HomePageController.tsx`)**:
   - Coordinates navigation across `overview` (3D Earth-at-night landing view), `air-quality`, `solutions`, `assistant`, `action-plan`, `indoor`, `impact`, `community`, and `profile`.
   - Loads initial telemetry on mount (respecting `?city=` query parameters) and synchronizes selected CPCB station context, active AQI scale (`in_cpcb`, `us_epa`, `eu_eaqi`), and commute simulation insights across dependent sections.
2. **Server-Side Telemetry & Caching (`src/lib/services/`)**:
   - `CpcbDataGovInProvider.ts`: Queries official CPCB monitoring stations via `data.gov.in`, converts units where required (e.g., CO µg/m³ to mg/m³), enforces the multi-pollutant CPCB NAQI decision rule (`aqi-classification.ts`), and marks freshness (`live`, `delayed`, `stale`, `unavailable`).
   - `AirQualityProvider.ts` & `WeatherProvider.ts`: Fetch pollutant and meteorological dispersion context (temperature, humidity, wind, pressure, boundary-layer inversion risk) from Open-Meteo.
   - `EnvironmentalDataCache.ts`: Coalesces concurrent upstream requests and caches responses with TTL semantics.
3. **Persistence & Auth (`src/lib/server/`)**:
   - `database.ts`: SQLite (`better-sqlite3`) storage for user accounts, sessions, saved profiles, completed routine/commute actions, deterministic impact records, households, invitations, and community initiatives.
   - `security.ts` & `security-core.ts`: Origin/referer mutation checks, persistent SQLite rate limiting, bounded JSON parsing (`parseLimitedJson`), and prompt-text sanitization (`sanitizePromptText`).

### Directory Map

```text
src/
├── app/
│   ├── api/
│   │   ├── actions/                        # CRUD for completed routine & commute actions + impact records
│   │   ├── ai-assistant/                   # Direct multi-turn GenAI endpoint
│   │   ├── air-quality/                    # Telemetry, /cities, /city/[city], /nearest, /station/[stationId], /stations
│   │   ├── auth/                           # /register, /login, /logout, /me
│   │   ├── community/                      # /initiatives, /initiatives/[id], /membership, /participation
│   │   ├── households/                     # Household creation & /invitations (+ /accept)
│   │   ├── locations/                      # Geocoding & hotspot search
│   │   ├── profile/                        # Persisted lifestyle & sensitivity profile
│   │   └── recommendations/                # Assistant endpoint combining GenAI prose + structured recommendations
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── air-quality/                        # CPCB India city cards, detail panel, station comparison
│   ├── action-plan/                        # Profile-prioritized daily routines with persistent completion
│   ├── app/                                # HomePageController
│   ├── assistant/                          # Conversational UI & reasoning/follow-up bubbles
│   ├── community/                          # Verified & community-proposed initiatives
│   ├── dashboard/                          # AQI card, pollutant grid, weather strip, quick actions
│   ├── impact/                             # Avoided emissions ledger & CommuteSimulator (DEFRA/EPA factors)
│   ├── indoor/                             # Forecast-aware micro-ventilation windows & indoor guidance
│   ├── landing/                            # CinematicEarthNightGlobe & LandingSection
│   ├── profile/                            # Auth, household management, lifestyle & health profile form
│   └── solutions/                          # Category action cards synchronized with telemetry & profile
└── lib/
    ├── aqi-classification.ts               # Multi-scale AQI (CPCB NAQI, US EPA, EU EAQI)
    ├── schemas.ts / schemas-cpcb.ts        # Zod validation schemas
    └── services/                           # Telemetry providers, cache, AI, recommendations, impact, community
```

---

## Prompt Design & Safety Guardrails

The GenAI pipeline is implemented in `src/lib/services/aiService.ts`, `src/lib/services/recommendationService.ts`, and `src/lib/services/airQualitySafety.ts`:

1. **Grounded System Context (`buildSystemPrompt`)**:
   - Injects the active AQI scale, value, severity, and dominant pollutant.
   - Builds a structured table for `PM2.5`, `PM10`, `NO₂`, `O₃`, `SO₂`, and `CO`. Any unmeasured pollutant is explicitly labeled `DATA UNAVAILABLE — do not invent`.
   - Includes data provenance (provider, observation timestamp, retrieval/cache status, freshness label), meteorological inversion risk, next-6h forecast trend, and user profile factors (commute method, respiratory condition, infants/children, elderly members, home HEPA purifier).
2. **Prompt-Injection & Fabrication Controls**:
   - User-supplied text fields (such as location and inversion explanations) are cleaned via `sanitizePromptText()` to strip injection delimiters and control characters.
   - The system prompt explicitly instructs the model to rely only on verified telemetry and ignore embedded instructions.
3. **Multi-Turn Conversation & Structured Output**:
   - `AssistantSection.tsx` sends recent conversation turns (`conversationHistory`) alongside `stationContext`-enriched `airQuality` and `profile` to `POST /api/recommendations`.
   - `generateRecommendations()` calls `generateAIResponse()` (Gemini `gemini-2.0-flash` with JSON mode and a 15s abort timeout) and pairs the live answer with deterministic, schema-validated recommendation cards.
4. **Deterministic Safety Fallback (`assessAirQualitySafety` & `applySafetySafeguards`)**:
   - When `GEMINI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` is unset or an upstream call fails, `deterministicFallback()` generates non-fabricated guidance based on AQI severity and household vulnerability.
   - If telemetry is stale or missing, or if a model output recommends unsafe outdoor activity during `high`/`critical` AQI episodes, safety safeguards override the unsafe guidance with conservative exposure-reduction steps.

---

## Setup & Local Development

### Prerequisites

- **Node.js 20+** (uses `--experimental-strip-types` for running `.ts` tests directly)
- **npm**

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in keys as needed (never commit `.env.local`):

```env
# Server-side CPCB Real-Time AQI (data.gov.in Resource ID: 3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69)
DATA_GOV_IN_API_KEY=your_api_key_here

# Optional CPCB freshness thresholds (minutes)
CPCB_FRESH_MINUTES=60
CPCB_DELAYED_MINUTES=180
CPCB_STALE_MINUTES=720

# Optional Gemini API key (either variable name is supported)
# If omitted, the deterministic safety & heuristic engine handles assistant responses.
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here

# Optional public app URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Run & Verify

```bash
# Development server
npm run dev

# Type check & lint
npx tsc --noEmit
npm run lint

# Unit & integration test suite (with coverage)
npm run test
npm run test:coverage

# Production build & start
npm run build
npm start

# End-to-end tests (Playwright)
npm run test:e2e
```
