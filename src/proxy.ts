import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Allow public access to the login page and auth API routes
  if (pathname === '/login' || pathname.startsWith('/api/auth')) {
    return NextResponse.next();
  }
  
  // Allow public access to static assets and Next.js internals
  if (
    pathname.startsWith('/_next') || 
    pathname.startsWith('/favicon.ico') ||
    pathname.includes('.') // basic check for files like .png, .css, etc.
  ) {
    return NextResponse.next();
  }

  // Check for our custom auth cookie
  const authCookie = request.cookies.get('finelai_auth');
  
  if (!authCookie || authCookie.value !== 'true') {
    // Redirect unauthenticated users to the login page
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Allow authenticated users to proceed
  return NextResponse.next();
}

export const config = {
  // Apply middleware to all routes except api/logs which might be hit by external services (like n8n)
  matcher: ['/((?!api/logs|_next/static|_next/image|favicon.ico).*)'],
};
