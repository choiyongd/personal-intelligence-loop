import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { configured, authEnv } from './lib/env';
import { platformAdminEnv, platformAdminCookie } from './lib/platform-admin-env';
import { REF_COOKIE, REF_COOKIE_DAYS, isReferralCode } from './lib/referral-code';

const authPaths = ['/feed', '/settings', '/saved', '/events', '/publish', '/operations', '/login', '/auth', '/account', '/classroom', '/api/v1/education'];
const needsAuth = (path: string) => !['/classroom/handout','/classroom/editorial','/classroom/accessibility'].includes(path)&&authPaths.some(p => path === p || path.startsWith(`${p}/`));

// A friend's invite link (/invite/<code>) or a shared story (?ref=<code>) leaves a 30-day note of who sent it.
// The first invite is kept; the note is read only when this browser becomes a reader.
function referralCode(request: NextRequest) {
  const fromPath = /^\/invite\/([^/]+)\/?$/.exec(request.nextUrl.pathname)?.[1];
  const code = fromPath ?? request.nextUrl.searchParams.get('ref');
  return isReferralCode(code) && !request.cookies.has(REF_COOKIE) ? code : null;
}

export async function proxy(request: NextRequest) {
  if(request.nextUrl.pathname==='/classroom/handout'){
    return NextResponse.next({headers:{'Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'}});
  }
  const ref = referralCode(request);
  let response = NextResponse.next({ request });
  const path=request.nextUrl.pathname;
  const isAdmin=path==='/admin'||path.startsWith('/admin/');
  const config=isAdmin?platformAdminEnv():configured()&&needsAuth(path)?authEnv():null;
  if (config) {
    const { url, key } = config;
    const client = createServerClient(url, key, {
      cookieOptions: isAdmin?platformAdminCookie:{ sameSite: 'lax', secure: process.env.NODE_ENV === 'production', httpOnly: true, path: '/' },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          values.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        }
      }
    });
    await client.auth.getUser();
    response.headers.set('Cache-Control', 'private, no-store');
  }
  if (ref) response.cookies.set(REF_COOKIE, ref, { path: '/', maxAge: 60 * 60 * 24 * REF_COOKIE_DAYS, sameSite: 'lax', httpOnly: true, secure: process.env.VERCEL === '1' });
  return response;
}
export const config = {
  matcher: [
    '/feed/:path*', '/settings/:path*', '/saved/:path*', '/events/:path*', '/publish/:path*', '/operations/:path*', '/login', '/auth/:path*', '/admin/:path*',
    '/invite/:path*', '/account/:path*', '/classroom/:path*', '/api/v1/education/:path*',
    { source: '/((?!_next/|api/|og/|fonts/|favicon).*)', has: [{ type: 'query', key: 'ref' }] }
  ]
};
