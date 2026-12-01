import { Redis } from "@upstash/redis";
import type { ChatMessage, Contact } from "@/domain/chat";
import type { ConversationRecord, InboxStore } from "./types";

const EVENT_TTL_SECONDS = 60 * 60 * 24 * 7;

function keyspace(namespace: string) {
  return {
    event: (id: string) => `${namespace}:event:${id}`,
    contact: (userId: string) => `${namespace}:contact:${userId}`,
    message: (id: string) => `${namespace}:message:${id}`,
    thread: (userId: string) => `${namespace}:thread:${userId}`,
    unread: (userId: string) => `${namespace}:unread:${userId}`,
    inbox: `${namespace}:inbox`,
  };
}

function parse<T>(raw: unknown): T | null {
  return typeof raw === "string" ? (JSON.parse(raw) as T) : null;
}

export class RedisInboxStore implements InboxStore {
  private readonly redis: Redis;
  private readonly key: ReturnType<typeof keyspace>;

  constructor({ url, token, namespace = "webchat" }: { url: string; token: string; namespace?: string }) {
    this.redis = new Redis({ url, token, automaticDeserialization: false });
    this.key = keyspace(namespace);
  }

  async ping() {
    await this.redis.ping();
  }

  async claimEvent(eventId: string) {
    const result = await this.redis.set(this.key.event(eventId), "1", { nx: true, ex: EVENT_TTL_SECONDS });
    return result === "OK";
  }

  async releaseEvent(eventId: string) {
    await this.redis.del(this.key.event(eventId));
  }

  async getContact(userId: string) {
    return parse<Contact>(await this.redis.get(this.key.contact(userId)));
  }

  async saveContact(contact: Contact) {
    await this.redis
      .multi()
      .set(this.key.contact(contact.userId), JSON.stringify(contact))
      .zadd(this.key.inbox, { nx: true }, { score: contact.firstSeenAt, member: contact.userId })
      .exec();
  }

  async addMessage(message: ChatMessage, options: { unread?: boolean } = {}) {
    const created = await this.redis.set(this.key.message(message.id), JSON.stringify(message), { nx: true });
    if (created !== "OK") return false;

    const tx = this.redis
      .multi()
      .zadd(this.key.thread(message.userId), { score: message.createdAt, member: message.id })
      .zadd(this.key.inbox, { gt: true }, { score: message.createdAt, member: message.userId });
    if (options.unread) tx.incr(this.key.unread(message.userId));
    await tx.exec();
    return true;
  }

  async getMessage(id: string) {
    return parse<ChatMessage>(await this.redis.get(this.key.message(id)));
  }

  async replaceMessage(message: ChatMessage) {
    await this.redis.set(this.key.message(message.id), JSON.stringify(message), { xx: true });
  }

  async listMessages(userId: string, limit: number) {
    const [ids, total] = await this.redis
      .pipeline()
      .zrange<string[]>(this.key.thread(userId), -limit, -1)
      .zcard(this.key.thread(userId))
      .exec<[string[], number]>();
    if (ids.length === 0) return { messages: [], total };

    const raw = await this.redis.mget<(string | null)[]>(...ids.map(this.key.message));
    const messages = raw.map((item) => parse<ChatMessage>(item)).filter((item): item is ChatMessage => item !== null);
    return { messages, total };
  }

  async listConversations(limit: number) {
    const ranked = await this.redis.zrange<string[]>(this.key.inbox, 0, limit - 1, { rev: true, withScores: true });
    const entries: { userId: string; score: number }[] = [];
    for (let index = 0; index < ranked.length; index += 2) {
      entries.push({ userId: ranked[index], score: Number(ranked[index + 1]) });
    }
    if (entries.length === 0) return [];

    const pipeline = this.redis.pipeline();
    for (const { userId } of entries) {
      pipeline.get(this.key.contact(userId));
      pipeline.get(this.key.unread(userId));
      pipeline.zrange(this.key.thread(userId), -1, -1);
    }
    const results = await pipeline.exec<unknown[]>();

    const rows = entries.map(({ userId, score }, index) => {
      const [contact, unread, last] = results.slice(index * 3, index * 3 + 3) as [unknown, unknown, string[]];
      return { userId, score, contact: parse<Contact>(contact), unread: Number(unread ?? 0), lastId: last[0] };
    });

    const lastIds = rows.flatMap((row) => (row.lastId ? [row.lastId] : []));
    const lastMessages = new Map<string, ChatMessage>();
    if (lastIds.length > 0) {
      const raw = await this.redis.mget<(string | null)[]>(...lastIds.map(this.key.message));
      for (const item of raw) {
        const message = parse<ChatMessage>(item);
        if (message) lastMessages.set(message.id, message);
      }
    }

    return rows.flatMap((row): ConversationRecord[] =>
      row.contact
        ? [
            {
              contact: row.contact,
              unread: row.unread,
              lastActivityAt: row.score,
              lastMessage: (row.lastId && lastMessages.get(row.lastId)) || null,
            },
          ]
        : [],
    );
  }

  async markRead(userId: string) {
    await this.redis.del(this.key.unread(userId));
  }
}
