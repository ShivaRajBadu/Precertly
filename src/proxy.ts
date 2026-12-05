import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: real session validation happens in requireUser() on every page and action.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("pc_session")) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/app/:path*"] };
