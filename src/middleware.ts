import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/accounts",
  "/learners",
  "/train",
  "/database",
  "/learning-evidence",
  "/audit",
] as const;

const ADMIN_COOKIE = "admin_token";

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function middleware(request: NextRequest) {
  if (!isProtected(request.nextUrl.pathname)) {
    return NextResponse.next();
  }
  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  if (!token) {
    const signin = new URL("/signin", request.url);
    signin.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(signin);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/accounts/:path*",
    "/learners/:path*",
    "/train/:path*",
    "/database/:path*",
    "/learning-evidence/:path*",
    "/audit/:path*",
  ],
};