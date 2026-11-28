# Updated BreatheWise PromptWars Alignment Audit

## Assessment method

Internal diagnostic weights:

- Core problem coverage: 25
- Functional requirement completeness: 25
- Real-world functionality and reliability: 20
- Target-user value and usability: 15
- Evidence, traceability and verification: 15

This is not an official PromptWars score.

## Updated score

Estimated score: **78 / 100**

| Area | Points |
|---|---:|
| Core problem coverage | 22 |
| Functional requirement completeness | 20 |
| Real-world functionality and reliability | 14 |
| Target-user value and usability | 11 |
| Evidence and traceability | 11 |
| **Total** | **78** |

## Why points were awarded

### Core problem coverage: 21/25

- All eight challenge requirements have corresponding implementation.
- Daily routines, indoor guidance, impact, community and profile modules remain.
- The largest remaining gap is genuine live Gemini and sensor integration.

### Functional requirement completeness: 17/25

- The app now has server-side auth and persistence.
- Community membership and initiative creation are backed by SQLite.
- Action and impact records are server-backed for signed-in users.
- Indoor sensor support remains unavailable.

### Real-world functionality and reliability: 13/20

- CPCB city endpoints were genuinely verified for Delhi, Ludhiana and Bhubaneswar.
- Location switching, station filtering and cache identity checks are implemented.
- Open-Meteo and CPCB are separated.
- Live Gemini and indoor sensor hardware remain unverified.

### Target-user value and usability: 10/15

- Profiles, households, actions, communities and indoor/action flows are accessible.
- Authentication UI is integrated into the profile page.
- The main journey remains dependent on atmosphere data and incomplete sensor workflows.

### Evidence and traceability: 7/15

- Automated test count and command results are recorded.
- Live CPCB and HTTP 200 responses are documented.
- Auth cross-session and unauthenticated access behavior were observed.
- No browser automation or live Gemini evidence was available.

## Remaining strongest alignment risks

1. Live Gemini provider behavior remains explicitly deferred.
2. Indoor sensor integration is absent.
3. Household member invitation/authorization is incomplete.
4. Rapid visual location switching lacks browser automation evidence.
5. Static and cached fallback states require continued operator monitoring.
6. Production deployment and secret management remain environment-specific.
