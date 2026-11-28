import { NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/server/auth';
import { secureJson } from '@/lib/server/security';

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  return secureJson({ user });
}
