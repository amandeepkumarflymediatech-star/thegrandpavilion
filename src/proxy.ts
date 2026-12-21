import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-pathname', request.nextUrl.pathname || '/');

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|uploads|wp-content|external|favicon\\.ico|robots\\.txt|sitemap\\.xml|llms\\.txt|llms\\.text|.*\\.(?:png|jpg|jpeg|webp|gif|avif|svg|css|js|ico|woff|woff2|ttf|map)).*)',
  ],
};
