export const SESSION_COOKIE = "webchat_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const encoder = new TextEncoder();

export interface AuthConfig {
  username: string;
  password: string;
  secret: string;
  demo: boolean;
  signup: boolean;
}

export function authConfig(): AuthConfig | null {
  const password = process.env.WEBCHAT_PASSWORD?.trim();
  if (!password) return null;
  return {
    username: process.env.WEBCHAT_USERNAME?.trim() || "admin",
    password,
    secret: process.env.WEBCHAT_SESSION_SECRET?.trim() || `${process.env.LINE_CHANNEL_SECRET ?? ""}:${password}`,
    demo: process.env.WEBCHAT_DEMO_LOGIN === "true",
    signup: process.env.WEBCHAT_ALLOW_SIGNUP === "true",
  };
}

function toBase64Url(bytes: ArrayBuffer | Uint8Array) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(value: string) {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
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

export async function createSessionToken(config: AuthConfig, username: string, now = Date.now()) {
  const expiresAt = now + SESSION_MAX_AGE_SECONDS * 1000;
  const payload = `${toBase64Url(encoder.encode(username))}.${expiresAt}`;
  return `${payload}.${await sign(config.secret, payload)}`;
}

export async function readSessionToken(config: AuthConfig, token: string | undefined, now = Date.now()) {
  if (!token) return null;
  const [user, expiresAt, signature, ...rest] = token.split(".");
  if (!user || !expiresAt || !signature || rest.length > 0 || !(Number(expiresAt) > now)) return null;
  const payload = `${user}.${expiresAt}`;
  if (!safeEqual(signature, await sign(config.secret, payload))) return null;
  try {
    return fromBase64Url(user);
  } catch {
    return null;
  }
}
