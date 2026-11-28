# Production Readiness Report — BreatheWise

## 1. Readiness Assessment

| Area | Readiness | Summary |
|---|---|---|
| TypeScript & Build | Ready | `tsc --noEmit`, `eslint`, and `next build` (22/22 routes) all pass cleanly with `strict: true`. |
| Automated Test Suite | Ready | 89 / 89 unit, integration, and security tests passing. |
| Security Controls | Ready (with documented operational notes) | Scrypt password hashing, HttpOnly/SameSite=Lax/Secure cookies, Origin/Referer mutation checks, bounded rate limiting, SQLite parameterized queries, AI prompt sanitization & deterministic safety rules, and `Cache-Control: no-store` on private APIs. |
| Dependency Security | Ready (prod) | `npm audit` shows **0 production vulnerabilities**. Dev-only `eslint-config-next@14.2.35` has 3 high / 1 moderate advisories in `glob`/`minimatch` (not in production runtime). |

## 2. Environment Configuration Requirements
- **`DATA_GOV_IN_API_KEY`**: Must be configured server-side in production for live CPCB telemetry (`CpcbDataGovInProvider` throws `ProviderUnavailableError` when missing in production rather than inventing data).
- **`GEMINI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY`**: Optional server-side key for Gemini AI responses; when omitted or invalid, `aiService.ts` and `recommendationService.ts` fall back deterministically.
- **SQLite Persistence**: `data/breathewise.sqlite` stores users, sessions, profiles, actions, impact records, households, and community initiatives on local disk (WAL mode, foreign keys enabled).

## 3. Deployment Risks & Remaining Operational Items
1. **Single-Instance State**: Rate limiting (`security-core.ts`), `EnvironmentalDataCache`, and SQLite (`better-sqlite3`) are process-local. Scaling horizontally across multiple containers requires externalizing sessions/rate-limits/cache to Redis and database storage to PostgreSQL/managed SQL.
2. **E2E Execution**: Run `npm run test:e2e` against a running production server (`npm run start`) in CI before final deployment sign-off.
3. **Dev Dependency Upgrade**: Plan a scheduled upgrade of `eslint` + `eslint-config-next` to `16.x` flat config to clear the 4 dev-only `npm audit` advisories.
