import "server-only";
import { ConfigError, redisConfig, requiresPersistentStore } from "@/lib/env";
import { MemoryInboxStore } from "./memory";
import { RedisInboxStore } from "./redis";
import type { InboxStore } from "./types";

const globalStore = globalThis as typeof globalThis & { __webchatStore?: InboxStore };

export function inboxStore(): InboxStore {
  if (globalStore.__webchatStore) return globalStore.__webchatStore;

  const redis = redisConfig();
  if (!redis && requiresPersistentStore()) throw new ConfigError(["KV_REST_API_URL", "KV_REST_API_TOKEN"]);

  globalStore.__webchatStore = redis ? new RedisInboxStore(redis) : new MemoryInboxStore();
  return globalStore.__webchatStore;
}

export type { InboxStore, ConversationRecord } from "./types";
