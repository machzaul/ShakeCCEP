import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Restrict the main gameplay kiosk screen ('/') to localhost only
  if (pathname === '/') {
    const host = request.headers.get('host') || '';
    const isLocalhostHost =
      host.startsWith('localhost') ||
      host.startsWith('127.0.0.1') ||
      host.startsWith('[::1]');

    // If accessed from outside localhost (e.g. mobile phone on local network/hotspot), redirect directly to /operator
    if (!isLocalhostHost) {
      const url = request.nextUrl.clone();
      url.pathname = '/operator';
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/'],
};

