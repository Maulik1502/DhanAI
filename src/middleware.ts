import NextAuth from 'next-auth';
import { authConfig } from '@/lib/auth.config';
import { NextResponse } from 'next/server';

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = !!req.auth;

  // Defensive fast-path bypass: Never intercept Next.js static chunks, API routes, or direct files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const publicRoutes = ['/login', '/demo'];
  const isPublic = publicRoutes.some((route) => pathname.startsWith(route));

  // 1. Unauthenticated users -> Redirect to /demo/<path> if originating from demo, else /login
  if (!isPublic && !isLoggedIn) {
    const referer = req.headers.get('referer');
    if (referer && referer.includes('/demo')) {
      return NextResponse.redirect(new URL(`/demo${pathname}`, req.url));
    }
    return NextResponse.redirect(new URL('/login', req.url));
  }

  // 2. Check for active elevated admin session (dhanai_admin_session)
  const adminCookie = req.cookies.get('dhanai_admin_session')?.value;
  let hasActiveAdminSession = false;

  if (adminCookie) {
    try {
      const parts = adminCookie.split('.');
      if (parts.length === 2) {
        let base64 = parts[0].replace(/-/g, '+').replace(/_/g, '/');
        while (base64.length % 4) {
          base64 += '=';
        }
        const jsonStr = atob(base64);
        const payload = JSON.parse(jsonStr);
        const nowSeconds = Math.floor(Date.now() / 1000);
        if (payload?.exp && payload.exp > nowSeconds && payload?.role === 'ADMIN_ELEVATED') {
          hasActiveAdminSession = true;
        }
      }
    } catch {
      hasActiveAdminSession = false;
    }
  }

  // 3. Authenticated users trying to access /login
  if (isLoggedIn && pathname === '/login') {
    return NextResponse.redirect(
      new URL(hasActiveAdminSession ? '/admin/dashboard' : '/dashboard', req.url)
    );
  }

  // 4. Root path handling
  if (pathname === '/') {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL('/login', req.url));
    }
    return NextResponse.redirect(
      new URL(hasActiveAdminSession ? '/admin/dashboard' : '/dashboard', req.url)
    );
  }

  // 5. Strict Admin Session Isolation:
  // Elevated admin sessions are strictly confined to /admin/* routes.
  // Direct opening of consumer user panel routes without logging out/closing the admin session is blocked.
  if (isLoggedIn && hasActiveAdminSession && !pathname.startsWith('/admin')) {
    return NextResponse.redirect(new URL('/admin/dashboard', req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public).*)'],
};
