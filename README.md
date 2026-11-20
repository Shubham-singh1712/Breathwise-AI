# AeroShield — Urban Air Quality & Winter Smog Assistant
> **PromptWars Virtual Challenge 6 — Phase 1: Core Application Implementation**

A GenAI-powered Urban Air Quality Assistant designed to help families and communities navigate severe winter smog and urban air pollution episodes. AeroShield synthesizes real-time atmospheric telemetry and thermal boundary layer inversion models with personal user profiles to recommend low-emission routines, outdoor exposure boundaries, and indoor air purification strategies with transparent reasoning.

---

## 🌍 Visual Identity & Design
- **Brand Symbol**: Earth/globe-inspired environmental technology aesthetic featuring atmospheric circulation streamlines and biosafety shield core.
- **Palette**: Natural greens (`#052e16`, `#15803d`, `#22c55e`), soft sage/slate neutrals, and calibrated EPA/WHO AQI risk spectrum colors.
- **Accessibility**: High-contrast typography, keyboard navigation (`role="tablist"`), and `@media (prefers-reduced-motion: reduce)` support.

---

## 🏛️ Application Architecture & Sections

```
src/
├── app/
│   ├── api/
│   │   ├── air-quality/route.ts      # Server-side Open-Meteo telemetry & calibrated demo scenarios
│   │   ├── ai-assistant/route.ts     # Server-side AI reasoning engine (Gemini API & local expert heuristic)
│   │   └── locations/route.ts        # Geocoding search & winter smog hotspot registry
│   ├── globals.css                   # Tailwind styles, dark mode, reduced motion
│   ├── layout.tsx                    # Root layout with ProfileProvider
│   └── page.tsx                      # Main controller managing telemetry, active section, scenario switches
├── components/
│   ├── BrandLogo.tsx                 # Earth/globe environmental technology brand symbol
│   ├── Navigation.tsx                # Responsive header nav, location selector modal, mobile bar
│   ├── common/
│   │   ├── Badge.tsx                 # Strongly-typed status badge
│   │   └── StatusBanner.tsx          # Real-time data provenance banner & scenario selector
│   ├── dashboard/
│   │   ├── DashboardSection.tsx      # Greeting, location, summary, and sub-panels
│   │   ├── AQICard.tsx               # Primary US EPA AQI numerical reading & gauge
│   │   ├── PollutantGrid.tsx         # PM2.5, PM10, NO2, O3, SO2, CO with WHO 24h limit ratios
│   │   ├── WeatherStrip.tsx          # Temperature, humidity, wind, and boundary layer inversion risk
│   │   └── QuickActionCards.tsx      # Immediate daily recommendations with 1-click AI links
│   ├── profile/
│   │   ├── ProfileContext.tsx        # LocalStorage persistence provider for user lifestyle profile
│   │   └── ProfileSection.tsx        # Zod-validated profile editor (commute, outdoor exposure, vulnerability)
│   ├── assistant/
│   │   ├── AssistantSection.tsx      # Conversational interface with topic chips and context badge
│   │   └── MessageBubble.tsx         # Chat bubble with collapsible reasoning chain & follow-up prompts
│   ├── action-plan/
│   │   └── ActionPlanSection.tsx     # Low-emission daily routines with benefits and limitations
│   └── indoor/
│       └── IndoorQualitySection.tsx  # Diurnal micro-ventilation schedule & sensor-dependent guidance
└── lib/
    ├── types.ts                      # Domain models (AQI, Pollutants, UserProfile, Actions, Chat)
    ├── schemas.ts                    # Zod validation schemas
    ├── aqi-utils.ts                  # EPA calculation, WHO guidelines, inversion physics
    ├── mock-data.ts                  # Demonstration datasets with transparent provenance labels
    └── services/
        ├── airQualityService.ts      # Open-Meteo live atmospheric telemetry data access layer
        ├── geocodingService.ts       # Location search
        └── aiService.ts              # Step-by-step reasoning engine
```

---

## 🚀 Running the Project

### Prerequisites
- Node.js 18+ (tested on Node v24)
- npm or pnpm

### Commands
```bash
# Install dependencies
npm install

# Start Next.js development server
npm run dev

# Run TypeScript type check
npx tsc --noEmit

# Build production bundle
npm run build

# Start production server
npm start
```

### Environment Variables (Optional)
Create `.env.local` for optional external generative AI key:
```env
# Optional: If unset, AeroShield automatically runs its domain-grounded heuristic reasoning engine
GEMINI_API_KEY=your_gemini_api_key_here
```

---

## 🔬 Data Transparency & Verification
- **Open-Meteo Global Air Quality API**: Free, open public telemetry service for PM2.5, PM10, NO2, O3, SO2, CO, and meteorological dispersion.
- **Demonstration Mode**: Clearly tagged and selectable scenarios (Delhi Smog emergency AQI 382, Salt Lake Valley Inversion AQI 168, Zurich Clean Baseline AQI 28) for offline testing and emergency preparedness demonstrations.
- **No Fabricated Readings**: Live and demonstration states are explicitly delineated in the top provenance banner.

