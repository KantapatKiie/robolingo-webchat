import { NextResponse, type NextRequest } from "next/server";

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
}

export function proxy(request: NextRequest) {
  const password = process.env.WEBCHAT_PASSWORD?.trim();
  if (!password) return NextResponse.next();

  const username = process.env.WEBCHAT_USERNAME?.trim() || "admin";
  const expected = `Basic ${btoa(`${username}:${password}`)}`;
  const provided = request.headers.get("authorization") ?? "";
  if (safeEqual(provided, expected)) return NextResponse.next();

  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Robolingo Webchat", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/((?!api/line/webhook|_next/static|_next/image|icon.svg|favicon.ico).*)"],
};
