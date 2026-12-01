import { NextResponse, type NextRequest } from "next/server";
import { authConfig, readSessionToken, SESSION_COOKIE } from "@/lib/auth/session";

const GUEST_PAGES = new Set(["/login", "/register"]);
const PUBLIC_API = new Set(["/api/auth/login", "/api/auth/register", "/api/auth/logout", "/api/health"]);

export async function proxy(request: NextRequest) {
  const config = authConfig();
  const { pathname, search } = request.nextUrl;
  if (!config) {
    return GUEST_PAGES.has(pathname) ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }

  if (PUBLIC_API.has(pathname)) return NextResponse.next();

  const user = await readSessionToken(config, request.cookies.get(SESSION_COOKIE)?.value);

  if (GUEST_PAGES.has(pathname)) {
    return user ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }
  if (user) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: { code: "unauthenticated", message: "กรุณาเข้าสู่ระบบอีกครั้ง" } }, { status: 401 });
  }

  const login = new URL("/login", request.url);
  if (pathname !== "/" || search) login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!api/line/webhook|_next/static|_next/image|icon.svg|favicon.ico).*)"],
};
