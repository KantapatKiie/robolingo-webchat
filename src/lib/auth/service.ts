import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { accountStore, type AccountStore } from "./accounts";
import { hashPassword, verifyPassword } from "./password";
import {
  authConfig,
  createSessionToken,
  readSessionToken,
  safeEqual,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  type AuthConfig,
} from "./session";

export const signInInput = z.object({
  username: z.string().trim().min(1, "กรอกชื่อผู้ใช้"),
  password: z.string().min(1, "กรอกรหัสผ่าน"),
});

export const signUpInput = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,32}$/, "ชื่อผู้ใช้ต้องมี 3–32 ตัว ใช้ได้เฉพาะ a-z, 0-9 และ _"),
  password: z.string().min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร").max(128, "รหัสผ่านยาวเกิน 128 ตัวอักษร"),
});

const INVALID_CREDENTIALS = new AppError(401, "invalid_credentials", "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");

export function createAuth(config: AuthConfig, accounts: AccountStore) {
  return {
    async authenticate({ username, password }: z.output<typeof signInInput>) {
      if (safeEqual(username, config.username)) {
        if (safeEqual(password, config.password)) return config.username;
        throw INVALID_CREDENTIALS;
      }
      const account = await accounts.find(username.toLowerCase());
      if (account && (await verifyPassword(password, account.passwordHash))) return account.username;
      throw INVALID_CREDENTIALS;
    },

    async register({ username, password }: z.output<typeof signUpInput>) {
      if (!config.signup) throw new AppError(403, "signup_disabled", "ยังไม่เปิดให้สมัครใช้งาน");
      if (username === config.username.toLowerCase()) {
        throw new AppError(409, "username_taken", "ชื่อผู้ใช้นี้มีคนใช้แล้ว");
      }
      const created = await accounts.create({ username, passwordHash: await hashPassword(password), createdAt: Date.now() });
      if (!created) throw new AppError(409, "username_taken", "ชื่อผู้ใช้นี้มีคนใช้แล้ว");
      return username;
    },
  };
}

export function requireAuth() {
  const config = authConfig();
  if (!config) throw new AppError(404, "auth_disabled", "ไม่ได้เปิดใช้ระบบเข้าสู่ระบบ");
  return { config, auth: createAuth(config, accountStore()) };
}

export async function startSession(config: AuthConfig, username: string) {
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(config, username), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function currentUser() {
  const config = authConfig();
  if (!config) return null;
  return readSessionToken(config, (await cookies()).get(SESSION_COOKIE)?.value);
}
