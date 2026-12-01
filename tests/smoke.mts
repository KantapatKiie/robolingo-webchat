import { createHmac } from "node:crypto";

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const USERNAME = process.env.WEBCHAT_USERNAME ?? "admin";
const PASSWORD = process.env.WEBCHAT_PASSWORD;
const CHANNEL_SECRET = process.env.LINE_CHANNEL_SECRET;

interface Result {
  name: string;
  ok: boolean;
  detail: string;
  ms: number;
}

const results: Result[] = [];
let session = "";

async function check(name: string, run: () => Promise<string>) {
  const started = performance.now();
  try {
    const detail = await run();
    results.push({ name, ok: true, detail, ms: performance.now() - started });
  } catch (error) {
    results.push({ name, ok: false, detail: error instanceof Error ? error.message : String(error), ms: performance.now() - started });
  }
}

function expectStatus(response: Response, ...expected: number[]) {
  if (!expected.includes(response.status)) {
    throw new Error(`expected ${expected.join(" or ")}, got ${response.status}`);
  }
  return `${response.status}`;
}

function request(path: string, init: RequestInit = {}) {
  return fetch(`${BASE_URL}${path}`, {
    redirect: "manual",
    ...init,
    headers: { ...(session ? { cookie: session } : {}), ...init.headers },
  });
}

function signedWebhook(body: string, secret: string) {
  return createHmac("sha256", secret).update(body).digest("base64");
}

await check("health reports ok", async () => {
  const response = await request("/api/health");
  const body = (await response.json()) as { status: string; checks: { storage: { driver: string; latencyMs: number } } };
  expectStatus(response, 200);
  return `${body.status}, ${body.checks.storage.driver} ${body.checks.storage.latencyMs}ms`;
});

await check("webhook rejects unsigned calls", async () => {
  const response = await request("/api/line/webhook", {
    method: "POST",
    headers: { "content-type": "application/json", "x-line-signature": "invalid" },
    body: JSON.stringify({ destination: "smoke", events: [] }),
  });
  return expectStatus(response, 401);
});

if (CHANNEL_SECRET) {
  await check("webhook accepts LINE verification", async () => {
    const body = JSON.stringify({ destination: "smoke", events: [] });
    const response = await request("/api/line/webhook", {
      method: "POST",
      headers: { "content-type": "application/json", "x-line-signature": signedWebhook(body, CHANNEL_SECRET) },
      body,
    });
    return expectStatus(response, 200);
  });
}

if (PASSWORD) {
  await check("inbox redirects guests to login", async () => {
    const response = await request("/");
    expectStatus(response, 307, 308);
    const location = response.headers.get("location") ?? "";
    if (!location.includes("/login")) throw new Error(`redirected to ${location}`);
    return `${response.status} -> /login`;
  });

  await check("api refuses guests", async () => expectStatus(await request("/api/conversations"), 401));

  await check("login page renders", async () => {
    const response = await request("/login");
    expectStatus(response, 200);
    if (!(await response.text()).includes("เข้าสู่ระบบ")) throw new Error("login form missing");
    return "200";
  });

  await check("wrong password is rejected", async () => {
    const response = await request("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: USERNAME, password: `${PASSWORD}-wrong` }),
    });
    return expectStatus(response, 401);
  });

  await check("login issues a session cookie", async () => {
    const response = await request("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
    });
    expectStatus(response, 204);
    const cookie = response.headers.getSetCookie().find((value) => value.startsWith("webchat_session="));
    if (!cookie) throw new Error("no webchat_session cookie");
    if (!/HttpOnly/i.test(cookie)) throw new Error("cookie is not HttpOnly");
    session = cookie.split(";")[0];
    return "204, HttpOnly";
  });
}

await check("inbox page renders", async () => {
  const response = await request("/");
  expectStatus(response, 200);
  const html = await response.text();
  if (!html.includes("Robolingo Webchat")) throw new Error("page title missing");
  return "200";
});

await check("conversations api returns a list", async () => {
  const response = await request("/api/conversations");
  expectStatus(response, 200);
  const body = (await response.json()) as unknown[];
  if (!Array.isArray(body)) throw new Error("not an array");
  return `${body.length} conversations`;
});

await check("thread api validates LINE user ids", async () =>
  expectStatus(await request("/api/conversations/not-a-user/messages"), 400),
);

console.log(`\nSmoke test against ${BASE_URL}\n`);
for (const result of results) {
  console.log(`${result.ok ? "PASS" : "FAIL"}  ${result.name.padEnd(36)} ${result.detail.padEnd(32)} ${Math.round(result.ms)}ms`);
}
const failed = results.filter((result) => !result.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed > 0 ? 1 : 0);
