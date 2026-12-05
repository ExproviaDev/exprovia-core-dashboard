import { NextResponse, type NextRequest } from 'next/server';
import { serverEnv } from '@/env';

/*
 * Browser → this dashboard (/api/v1/admin/...) → backend (API_URL/api/v1/admin/...)
 *
 * Why a proxy instead of calling the backend from the browser:
 * - the login cookie (exp_admin) lands on the dashboard's own domain, so it is sent
 *   on every request even when the two apps live on different sites (e.g. *.onrender.com)
 * - no CORS between browser and backend
 * - API_URL is read at runtime, so it is not baked into the JS at build time
 */
export function proxy(req: NextRequest) {
  const target = new URL(req.nextUrl.pathname + req.nextUrl.search, serverEnv().API_URL);
  return NextResponse.rewrite(target);
}

// Only admin API calls go through. Pages and static files never reach this function.
export const config = { matcher: '/api/v1/admin/:path*' };
