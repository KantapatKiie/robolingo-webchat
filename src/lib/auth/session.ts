export const SESSION_COOKIE = "webchat_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const encoder = new TextEncoder();

export interface AuthConfig {
  username: string;
  password: string;
  secret: string;
  demo: boolean;
}

export function authConfig(): AuthConfig | null {
  const password = process.env.WEBCHAT_PASSWORD?.trim();
  if (!password) return null;
  const username = process.env.WEBCHAT_USERNAME?.trim() || "admin";
  const secret = process.env.WEBCHAT_SESSION_SECRET?.trim() || `${process.env.LINE_CHANNEL_SECRET ?? ""}:${password}`;
  return { username, password, secret, demo: process.env.WEBCHAT_DEMO_LOGIN === "true" };
}

function toBase64Url(bytes: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function sign(secret: string, payload: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)));
}

export function safeEqual(a: string, b: string) {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  let diff = left.length ^ right.length;
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    diff |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }
  return diff === 0;
}

export async function createSessionToken(config: AuthConfig, now = Date.now()) {
  const expiresAt = now + SESSION_MAX_AGE_SECONDS * 1000;
  const payload = `${config.username}.${expiresAt}`;
  return `${payload}.${await sign(config.secret, payload)}`;
}

export async function verifySessionToken(config: AuthConfig, token: string | undefined, now = Date.now()) {
  if (!token) return false;
  const separator = token.lastIndexOf(".");
  if (separator <= 0) return false;
  const payload = token.slice(0, separator);
  const [username, expiresAt] = payload.split(".");
  if (username !== config.username || !(Number(expiresAt) > now)) return false;
  return safeEqual(token.slice(separator + 1), await sign(config.secret, payload));
}
