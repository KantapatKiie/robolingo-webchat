import "server-only";
import { Redis } from "@upstash/redis";
import { ConfigError, redisConfig, requiresPersistentStore } from "@/lib/env";

export interface Account {
  username: string;
  passwordHash: string;
  createdAt: number;
}

export interface AccountStore {
  find(username: string): Promise<Account | null>;
  create(account: Account): Promise<boolean>;
}

export class MemoryAccountStore implements AccountStore {
  private readonly accounts = new Map<string, Account>();

  async find(username: string) {
    return this.accounts.get(username) ?? null;
  }

  async create(account: Account) {
    if (this.accounts.has(account.username)) return false;
    this.accounts.set(account.username, account);
    return true;
  }
}

export class RedisAccountStore implements AccountStore {
  private readonly redis: Redis;

  constructor(
    config: { url: string; token: string },
    private readonly namespace = "webchat",
  ) {
    this.redis = new Redis({ ...config, automaticDeserialization: false });
  }

  async find(username: string) {
    const raw = await this.redis.get<string>(`${this.namespace}:account:${username}`);
    return raw ? (JSON.parse(raw) as Account) : null;
  }

  async create(account: Account) {
    const result = await this.redis.set(`${this.namespace}:account:${account.username}`, JSON.stringify(account), {
      nx: true,
    });
    return result === "OK";
  }
}

const globalAccounts = globalThis as typeof globalThis & { __webchatAccounts?: AccountStore };

export function accountStore(): AccountStore {
  if (globalAccounts.__webchatAccounts) return globalAccounts.__webchatAccounts;
  const redis = redisConfig();
  if (!redis && requiresPersistentStore()) throw new ConfigError(["KV_REST_API_URL", "KV_REST_API_TOKEN"]);
  globalAccounts.__webchatAccounts = redis ? new RedisAccountStore(redis) : new MemoryAccountStore();
  return globalAccounts.__webchatAccounts;
}
