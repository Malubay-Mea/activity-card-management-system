import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get('actipass_session');

  let session: { userId: string; role: string } | null = null;
  if (sessionCookie?.value) {
    try {
      // Decode URL-safe Base64 token
      const raw = atob(sessionCookie.value.replace(/-/g, '+').replace(/_/g, '/'));
      session = JSON.parse(raw);
    } catch (e) {
      try {
        session = JSON.parse(sessionCookie.value);
      } catch (err) {
        session = null;
      }
    }
  }

  // 1. Root page "/" redirection: direct to proper dashboard or login
  if (pathname === '/') {
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (session.role === 'OFFICER' || session.role === 'ADMIN') {
      return NextResponse.redirect(new URL('/officer', request.url));
    }
    return NextResponse.redirect(new URL('/student', request.url));
  }

  // 2. Protect Student area "/student": requires login
  if (pathname.startsWith('/student')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  // 3. Protect Officer area "/officer": requires OFFICER or ADMIN role
  if (pathname.startsWith('/officer')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (session.role !== 'OFFICER' && session.role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/student', request.url));
    }
  }

  // 4. Redirect already authenticated users away from /login and /register
  // This prevents accidental mobile back navigation from landing on login and appearing logged out
  if (pathname === '/login' || pathname === '/register') {
    if (session) {
      if (session.role === 'OFFICER' || session.role === 'ADMIN') {
        return NextResponse.redirect(new URL('/officer', request.url));
      }
      return NextResponse.redirect(new URL('/student', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/register', '/student/:path*', '/officer/:path*'],
};
