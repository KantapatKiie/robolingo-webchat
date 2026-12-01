import { cookies } from "next/headers";
import { z } from "zod";
import { authConfig, createSessionToken, safeEqual, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/auth/session";
import { AppError, errorResponse } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation";

const credentials = z.object({
  username: z.string().trim().min(1, "กรอกชื่อผู้ใช้"),
  password: z.string().min(1, "กรอกรหัสผ่าน"),
});

export async function POST(request: Request) {
  try {
    const config = authConfig();
    if (!config) return new Response(null, { status: 204 });

    const input = parseOrThrow(credentials, await request.json().catch(() => null));
    const valid = safeEqual(input.username, config.username) && safeEqual(input.password, config.password);
    if (!valid) throw new AppError(401, "invalid_credentials", "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");

    (await cookies()).set(SESSION_COOKIE, await createSessionToken(config), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
