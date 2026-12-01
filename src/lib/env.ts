import "server-only";

export class ConfigError extends Error {
  constructor(readonly missing: string[]) {
    super(`Missing environment variables: ${missing.join(", ")}`);
    this.name = "ConfigError";
  }
}

function read(name: string) {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function lineConfig() {
  const channelSecret = read("LINE_CHANNEL_SECRET");
  const channelAccessToken = read("LINE_CHANNEL_ACCESS_TOKEN");
  if (!channelSecret || !channelAccessToken) {
    throw new ConfigError(
      [
        channelSecret ? null : "LINE_CHANNEL_SECRET",
        channelAccessToken ? null : "LINE_CHANNEL_ACCESS_TOKEN",
      ].filter((name): name is string => name !== null),
    );
  }
  return { channelSecret, channelAccessToken };
}

export function redisConfig() {
  const url = read("KV_REST_API_URL") ?? read("UPSTASH_REDIS_REST_URL");
  const token = read("KV_REST_API_TOKEN") ?? read("UPSTASH_REDIS_REST_TOKEN");
  return url && token ? { url, token } : null;
}

export function requiresPersistentStore() {
  return process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
}

export function missingConfig() {
  const missing: string[] = [];
  try {
    lineConfig();
  } catch (error) {
    if (error instanceof ConfigError) missing.push(...error.missing);
    else throw error;
  }
  if (!redisConfig() && requiresPersistentStore()) missing.push("KV_REST_API_URL", "KV_REST_API_TOKEN");
  return missing;
}
