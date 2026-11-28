# Security Audit — BreatheWise

> **Scope & Disclaimer**: This document records code-level security review, remediation, and local automated security tests performed on the BreatheWise repository. It does not constitute formal third-party security certification.

## 1. Executive Summary

| Domain | Status | Notes |
|---|---|---|
| Authentication (`src/lib/server/auth.ts`) | Verified | `crypto.scryptSync` + per-user random 16-byte salt + `crypto.timingSafeEqual`; 32-byte hex session IDs stored in SQLite (`sessions`) with 7-day expiry, `httpOnly`, `sameSite: 'lax'`, `secure` in production; invalid cookie formats rejected before DB query. |
| Authorization & IDOR | Verified | Session user checked server-side on all private routes (`/api/profile`, `/api/actions`, `/api/households/*`, `/api/community/*`); ownership/membership enforced via SQL `WHERE user_id = ?` and organizer checks. |
| CSRF & Origin Controls (`src/proxy.ts`, `security-core.ts`) | Hardened | `validateMutationOrigin` checks `Origin` header and falls back to `Referer` host verification on `POST`/`PUT`/`PATCH`/`DELETE`. |
| API Rate Limiting & Payloads | Hardened | Auth routes (`/api/auth/login`, `/api/auth/register`) and AI routes (`/api/ai-assistant`, `/api/recommendations`) enforce bounded in-memory rate limits + `parseLimitedJson` (32–64 KB limits). |
| Security Headers & Cache Control | Hardened | `secureJson` applies `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP`, and `Cache-Control: no-store, private` on private/auth endpoints. `src/proxy.ts` sets CSP (`frame-ancestors 'none'`). |
| AI Security (`aiService.ts`) | Hardened | `sanitizePromptText` strips control characters and neutralizes prompt-injection delimiters (`---`, `###`, `SYSTEM:`, `ignore previous instructions`); deterministic safety override blocks unsafe outdoor advice when AQI is High/Critical or data is stale/unavailable. |
| Injection & SQLite | Verified | All `better-sqlite3` queries in `src/app/api/**` and `src/lib/server/auth.ts` use parameterized `?` placeholders; dynamic route/query IDs validated against `/^[a-zA-Z0-9_-]{1,128}$/`. |
| Secrets & Configuration | Hardened | Removed hardcoded `DEV_SAMPLE_KEY` literal from `src/lib/services/providers/CpcbDataGovInProvider.ts`; moved local dev key into gitignored `.env.local`. |

## 2. Detailed Findings & Remediation Evidence

1. **HIGH — Unbounded Rate-Limit Store (`src/lib/server/security-core.ts`)**
   - **Root Cause**: `attemptStore` `Map` never evicted expired entries.
   - **Fix**: Added `pruneAttemptStore(now)` with `MAX_RATE_LIMIT_ENTRIES = 5000`.
   - **Verification**: Tested in `test/security-hardening.test.ts` (`limits repeated authentication attempts and resets after window`).

2. **HIGH — Missing Rate Limiting & Weak Input Validation on AI Endpoints (`src/app/api/ai-assistant/route.ts`, `src/app/api/recommendations/route.ts`)**
   - **Root Cause**: `airQuality` and `profile` accepted `z.unknown()` / `z.object({}).passthrough()`, and no rate limit protected LLM calls.
   - **Fix**: Added per-IP rate limiting (`20 req / 60s`), `UserProfileSchema.partial()` validation, bounded `airQuality` schema, and `sanitizePromptText` in `aiService.ts`.
   - **Verification**: Tested in `test/security-hardening.test.ts` (`sanitizes prompt injection delimiters and control characters` and `enforces deterministic AI safety fallback for fresh Very Poor AQI without leaking secrets`).

3. **HIGH — Missing `Cache-Control: no-store` & Route-Level Security Headers on Private APIs**
   - **Root Cause**: Several authenticated handlers returned `NextResponse.json(...)` directly without `applySecurityHeaders` or `no-store`.
   - **Fix**: Added `secureJson()` in `src/lib/server/security.ts` and applied it across `/api/auth/me`, `/api/actions`, `/api/households`, `/api/households/invitations`, `/api/households/invitations/accept`, `/api/community/initiatives/[id]`, `/api/community/membership`, `/api/community/participation`, `/api/ai-assistant`, and `/api/recommendations`.

4. **MEDIUM — Hardcoded Development API Key Literal (`CpcbDataGovInProvider.ts`)**
   - **Root Cause**: `DEV_SAMPLE_KEY` was embedded in source code.
   - **Fix**: Removed literal from `CpcbDataGovInProvider.ts`; reads `process.env.DATA_GOV_IN_API_KEY` (or `process.env.DATA_GOV_IN_DEV_KEY` in non-production from gitignored `.env.local`).

5. **MEDIUM — Missing `Referer` Fallback in `validateMutationOrigin` (`security-core.ts`)**
   - **Fix**: Added `referer` host validation when `Origin` is absent on mutating requests.
   - **Verification**: Tested in `test/security-hardening.test.ts` (`rejects cross-origin referer when Origin header is absent`).

## 3. Dependency Vulnerability Scan (`npm audit --json`)
- **Production Dependencies (`33` packages)**: **0 vulnerabilities** (`critical: 0, high: 0, moderate: 0, low: 0`).
- **Development Dependencies (`390` packages)**: 3 high, 1 moderate reported exclusively in `eslint-config-next@14.2.35` -> `@next/eslint-plugin-next` -> `glob` / `minimatch` (dev-time linting tooling only; not shipped in production bundle). Upgrading `eslint-config-next` to `16.4.6` requires migrating `eslint` from `8.57.1` to ESLint 9 flat config and was deferred to avoid breaking lint tooling mid-release.
