import { NextRequest, NextResponse } from 'next/server';
import { applySecurityHeaders, validateMutationOrigin } from '@/lib/server/security';

export function proxy(request: NextRequest) {
  if (!validateMutationOrigin(request)) {
    return applySecurityHeaders(
      NextResponse.json({ error: 'Cross-origin request rejected' }, { status: 403 })
    );
  }

  const response = NextResponse.next();
  applySecurityHeaders(response);
  response.headers.set(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "worker-src 'self' blob:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ')
  );
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
