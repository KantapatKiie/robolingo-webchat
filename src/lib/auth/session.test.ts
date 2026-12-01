import { describe, expect, it } from "vitest";
import { createSessionToken, readSessionToken, safeEqual, SESSION_MAX_AGE_SECONDS, type AuthConfig } from "./session";

const config: AuthConfig = { username: "admin", password: "test-password", secret: "s3cret", demo: true, signup: true };
const NOW = 1_764_570_000_000;

describe("session tokens", () => {
  it("round-trips the signed-in username", async () => {
    const token = await createSessionToken(config, "mint_01", NOW);
    expect(await readSessionToken(config, token, NOW + 1000)).toBe("mint_01");
  });

  it("encodes usernames so separators cannot forge another account", async () => {
    const token = await createSessionToken(config, "a.b", NOW);
    expect(token.split(".")).toHaveLength(3);
    expect(await readSessionToken(config, token, NOW)).toBe("a.b");
  });

  it("rejects tampered, foreign, expired and malformed tokens", async () => {
    const token = await createSessionToken(config, "admin", NOW);
    const [user, expiry, signature] = token.split(".");

    expect(await readSessionToken(config, `${user}.${Number(expiry) + 1}.${signature}`, NOW)).toBeNull();
    expect(await readSessionToken(config, `root.${expiry}.${signature}`, NOW)).toBeNull();
    expect(await readSessionToken({ ...config, secret: "other" }, token, NOW)).toBeNull();
    expect(await readSessionToken(config, token, NOW + SESSION_MAX_AGE_SECONDS * 1000 + 1)).toBeNull();
    expect(await readSessionToken(config, `${token}.extra`, NOW)).toBeNull();
    expect(await readSessionToken(config, undefined, NOW)).toBeNull();
    expect(await readSessionToken(config, "garbage", NOW)).toBeNull();
  });

  it("compares strings of different lengths without short-circuiting to true", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(safeEqual("", "a")).toBe(false);
  });
});
