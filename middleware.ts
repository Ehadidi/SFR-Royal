import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

function noCacheRedirect(url: URL) {
  const response = NextResponse.redirect(url);
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  return response;
}

export function middleware(request: NextRequest) {
  // Get token from cookies
  const token = request.cookies.get('token')?.value;
  
  const { pathname } = request.nextUrl;
  
  // If user has token and trying to access auth pages, redirect to dashboard
  if (token && pathname.startsWith('/auth')) {
    return noCacheRedirect(new URL('/dashboard', request.url));
  }
  
  // If user doesn't have token and trying to access protected routes, redirect to auth
  if (!token && !pathname.startsWith('/auth') && pathname !== '/') {
    return noCacheRedirect(new URL('/auth', request.url));
  }
  // If user visits root path
  if (pathname === '/') {
    if (token) {
      return noCacheRedirect(new URL('/dashboard', request.url));
    } else {
      return noCacheRedirect(new URL('/auth', request.url));
    }
  }
  
  const response = NextResponse.next();
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  return response;
}

// Configure which routes the middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|images|.*\\..*).*)',
  ],
};

