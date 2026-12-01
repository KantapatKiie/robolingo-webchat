import { connection } from "next/server";
import { missingConfig, redisConfig } from "@/lib/env";
import { inboxStore } from "@/lib/store";

export async function GET() {
  await connection();
  const missing = missingConfig();
  const started = performance.now();
  let storage: "up" | "down" = "down";
  try {
    await inboxStore().ping();
    storage = "up";
  } catch {
    storage = "down";
  }

  const healthy = missing.length === 0 && storage === "up";
  return Response.json(
    {
      status: healthy ? "ok" : "degraded",
      checks: {
        config: missing.length === 0 ? "complete" : { missing },
        storage: { driver: redisConfig() ? "redis" : "memory", status: storage, latencyMs: Math.round(performance.now() - started) },
      },
    },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
