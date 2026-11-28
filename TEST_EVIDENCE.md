# BreatheWise Test Evidence

## Commands executed

### TypeScript

```text
npx tsc --noEmit
```

Result: passed.

### Automated tests

```text
npm test
```

Result: 83 passed, 0 failed.

The suite includes AQI classification, provider schemas, recommendation safety, data separation, weather, cache, impact/community, location safety and persistent authentication tests.

### Lint

```text
npm run lint
```

Result: completed without errors. Two hook dependency warnings remain:

- `AssistantSection` initial prompt effect.
- `LandingSection` location station effect.

### Playwright

```text
npm run test:e2e
```

Result: 3 passed.

Covered:

- Homepage Chromium rendering and profile discovery.
- Delhi, Ludhiana and Bhubaneswar city-route station isolation.
- Unauthenticated profile API rejection.

### Production build

```text
npm run build
```

Result: passed.

Next.js generated all authentication, profile, action, community, household, air-quality and recommendation routes successfully.

## Live provider evidence

Direct and Next.js CPCB city checks returned HTTP 200 for:

- Delhi: 7 city-matched stations.
- Ludhiana: 1 city-matched station.
- Bhubaneswar: 1 city-matched station.

The station observation timestamp was `2026-11-27T13:30:00.000Z` during live checks. Some stations had incomplete pollutant coverage and were marked `insufficient_pollutants`.

## Authentication evidence

Live smoke checks verified:

- Registration created a user.
- Login restored a user session.
- Profile update persisted in SQLite.
- Profile read returned Ludhiana after logout/login.
- Unauthenticated profile read was blocked.
- Action record creation succeeded.
- Community initiative creation succeeded.

## Remaining test limitations

- Gemini live-key testing was not performed.
- Browser automation for rapid visual location switching was not available.
- Real indoor sensor hardware was not available.
- The provider tests that require external credentials should be repeated in production with a private `DATA_GOV_IN_API_KEY`.
