import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookie, destroySession } from '@/lib/server/auth';
import { applySecurityHeaders } from '@/lib/server/security';

export async function POST(request: NextRequest) {
  destroySession(request);
  return applySecurityHeaders(clearSessionCookie(NextResponse.json({ success: true })));
}
