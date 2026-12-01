import { describe, expect, it } from "vitest";
import { createSessionToken, safeEqual, SESSION_MAX_AGE_SECONDS, verifySessionToken, type AuthConfig } from "./session";

const config: AuthConfig = { username: "admin", password: "test-password", secret: "s3cret", demo: true };
const NOW = 1_764_570_000_000;

describe("session tokens", () => {
  it("accepts a fresh token signed with the same secret", async () => {
    const token = await createSessionToken(config, NOW);
    expect(await verifySessionToken(config, token, NOW + 1000)).toBe(true);
  });

  it("rejects tampered, foreign, expired and missing tokens", async () => {
    const token = await createSessionToken(config, NOW);
    const [user, expiry, signature] = token.split(".");

    expect(await verifySessionToken(config, `${user}.${Number(expiry) + 1}.${signature}`, NOW)).toBe(false);
    expect(await verifySessionToken({ ...config, secret: "other" }, token, NOW)).toBe(false);
    expect(await verifySessionToken({ ...config, username: "root" }, token, NOW)).toBe(false);
    expect(await verifySessionToken(config, token, NOW + SESSION_MAX_AGE_SECONDS * 1000 + 1)).toBe(false);
    expect(await verifySessionToken(config, undefined, NOW)).toBe(false);
    expect(await verifySessionToken(config, "garbage", NOW)).toBe(false);
  });

  it("compares strings of different lengths without short-circuiting to true", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(safeEqual("", "a")).toBe(false);
  });
});
