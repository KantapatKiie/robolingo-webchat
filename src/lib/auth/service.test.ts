import { beforeEach, describe, expect, it } from "vitest";
import { MemoryAccountStore } from "./accounts";
import { hashPassword, verifyPassword } from "./password";
import { createAuth, signUpInput } from "./service";
import type { AuthConfig } from "./session";

const config: AuthConfig = { username: "admin", password: "test-password", secret: "s3cret", demo: false, signup: true };

describe("password hashing", () => {
  it("verifies the original password and nothing else", async () => {
    const hash = await hashPassword("correct horse");
    expect(hash).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(await verifyPassword("correct horse", hash)).toBe(true);
    expect(await verifyPassword("correct horsE", hash)).toBe(false);
  });

  it("salts every hash", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });

  it("rejects unknown hash formats", async () => {
    expect(await verifyPassword("x", "md5$abc")).toBe(false);
  });
});

describe("auth service", () => {
  let auth: ReturnType<typeof createAuth>;

  beforeEach(() => {
    auth = createAuth(config, new MemoryAccountStore());
  });

  it("signs in the configured admin", async () => {
    await expect(auth.authenticate({ username: "admin", password: "test-password" })).resolves.toBe("admin");
    await expect(auth.authenticate({ username: "admin", password: "nope" })).rejects.toMatchObject({
      code: "invalid_credentials",
    });
  });

  it("registers a new account and signs it in with the same password", async () => {
    await expect(auth.register({ username: "mint_01", password: "longenough" })).resolves.toBe("mint_01");
    await expect(auth.authenticate({ username: "MINT_01", password: "longenough" })).resolves.toBe("mint_01");
    await expect(auth.authenticate({ username: "mint_01", password: "wrong-pass" })).rejects.toMatchObject({
      status: 401,
    });
  });

  it("refuses duplicate and reserved usernames", async () => {
    await auth.register({ username: "mint_01", password: "longenough" });
    await expect(auth.register({ username: "mint_01", password: "another-one" })).rejects.toMatchObject({
      code: "username_taken",
    });
    await expect(auth.register({ username: "admin", password: "longenough" })).rejects.toMatchObject({
      code: "username_taken",
    });
  });

  it("returns the same error for unknown users and wrong passwords", async () => {
    const unknown = auth.authenticate({ username: "ghost", password: "whatever" }).catch((error) => error);
    expect(await unknown).toMatchObject({ code: "invalid_credentials", message: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
  });

  it("blocks sign up when it is turned off", async () => {
    const closed = createAuth({ ...config, signup: false }, new MemoryAccountStore());
    await expect(closed.register({ username: "mint_01", password: "longenough" })).rejects.toMatchObject({
      status: 403,
    });
  });

  it("validates sign up input", () => {
    expect(signUpInput.safeParse({ username: "Mint_01", password: "longenough" }).data?.username).toBe("mint_01");
    expect(signUpInput.safeParse({ username: "a.b", password: "longenough" }).success).toBe(false);
    expect(signUpInput.safeParse({ username: "ok_name", password: "short" }).success).toBe(false);
  });
});
