import { NextResponse } from 'next/server';
import {
  ProviderAuthError,
  ProviderRateLimitError,
  ProviderUnavailableError,
} from '@/lib/services/providers/CpcbDataGovInProvider';
import { secureJson } from '@/lib/server/security';

/**
 * Shared error mapper for CPCB data.gov.in API routes.
 * Maps upstream auth, rate-limit, and availability errors to HTTP 503 without leaking secrets.
 */
export function handleCpcbRouteError(err: unknown, fallbackError: string): NextResponse {
  if (err instanceof ProviderAuthError) {
    return secureJson(
      { error: 'CPCB data unavailable', reason: 'API authentication failed.' },
      { status: 503 }
    );
  }
  if (err instanceof ProviderRateLimitError) {
    return secureJson(
      { error: 'CPCB data temporarily rate-limited', reason: err.message },
      { status: 503 }
    );
  }
  if (err instanceof ProviderUnavailableError) {
    return secureJson(
      { error: 'CPCB data temporarily unavailable', reason: err.message },
      { status: 503 }
    );
  }
  const message = err instanceof Error ? err.message : String(err);
  return secureJson({ error: fallbackError, message }, { status: 500 });
}
