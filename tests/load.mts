import { createHmac } from "node:crypto";
import autocannon, { type Result } from "autocannon";

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const USERNAME = process.env.WEBCHAT_USERNAME ?? "admin";
const PASSWORD = process.env.WEBCHAT_PASSWORD;
const CHANNEL_SECRET = process.env.LINE_CHANNEL_SECRET;
const CONNECTIONS = Number(process.env.LOAD_CONNECTIONS ?? 10);
const DURATION = Number(process.env.LOAD_DURATION ?? 15);
const MAX_P99_MS = Number(process.env.LOAD_MAX_P99_MS ?? 1500);
const MAX_ERROR_RATE = Number(process.env.LOAD_MAX_ERROR_RATE ?? 0.01);

interface Scenario {
  name: string;
  path: string;
  method: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
}

async function signIn(): Promise<Record<string, string>> {
  if (!PASSWORD) return {};
  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: USERNAME, password: PASSWORD }),
  });
  const cookie = response.headers.getSetCookie().find((value) => value.startsWith("webchat_session="));
  if (!cookie) throw new Error(`login failed with ${response.status}`);
  return { cookie: cookie.split(";")[0] };
}

function run(scenario: Scenario) {
  return new Promise<Result>((resolve, reject) => {
    autocannon(
      {
        url: `${BASE_URL}${scenario.path}`,
        method: scenario.method,
        headers: scenario.headers,
        body: scenario.body,
        connections: CONNECTIONS,
        duration: DURATION,
      },
      (error, result) => (error ? reject(error) : resolve(result)),
    );
  });
}

const auth = await signIn();
const scenarios: Scenario[] = [
  { name: "GET /api/conversations", path: "/api/conversations", method: "GET", headers: auth },
  { name: "GET /api/health", path: "/api/health", method: "GET" },
];

if (CHANNEL_SECRET) {
  const body = JSON.stringify({ destination: "load-test", events: [] });
  scenarios.push({
    name: "POST /api/line/webhook (signed)",
    path: "/api/line/webhook",
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-line-signature": createHmac("sha256", CHANNEL_SECRET).update(body).digest("base64"),
    },
    body,
  });
}

console.log(`\nLoad test against ${BASE_URL}: ${CONNECTIONS} connections for ${DURATION}s per scenario`);
console.log(`Budget: p99 <= ${MAX_P99_MS}ms, error rate <= ${(MAX_ERROR_RATE * 100).toFixed(1)}%\n`);

let failed = false;
for (const scenario of scenarios) {
  const result = await run(scenario);
  const total = result.requests.total;
  const errors = result.errors + result.timeouts + result.non2xx;
  const errorRate = total > 0 ? errors / total : 1;
  const pass = result.latency.p99 <= MAX_P99_MS && errorRate <= MAX_ERROR_RATE;
  failed ||= !pass;

  console.log(
    [
      pass ? "PASS" : "FAIL",
      scenario.name.padEnd(34),
      `${result.requests.average.toFixed(1)} req/s`.padEnd(14),
      `p50 ${result.latency.p50}ms`.padEnd(12),
      `p99 ${result.latency.p99}ms`.padEnd(13),
      `${total} requests, ${errors} errors`,
    ].join("  "),
  );
}

process.exit(failed ? 1 : 0);
