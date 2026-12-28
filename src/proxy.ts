import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname || '/';
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-pathname', pathname);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // Ensure public HTML pages are cacheable instead of forcing no-store
  if (!pathname.startsWith('/admin') && !pathname.startsWith('/api')) {
    response.headers.set(
      'Cache-Control',
      'public, max-age=300, s-maxage=300, stale-while-revalidate=600'
    );
  } else {
    response.headers.set('Cache-Control', 'private, no-store, max-age=0');
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|uploads|wp-content|external|favicon\\.ico|robots\\.txt|sitemap\\.xml|llms\\.txt|llms\\.text|.*\\.(?:png|jpg|jpeg|webp|gif|avif|svg|css|js|ico|woff|woff2|ttf|map)).*)',
  ],
};
