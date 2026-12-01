import { randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { ChatMessage, Contact } from "@/domain/chat";
import { MemoryInboxStore } from "./memory";
import { RedisInboxStore } from "./redis";
import type { InboxStore } from "./types";

const redisUrl = process.env.KV_REST_API_URL;
const redisToken = process.env.KV_REST_API_TOKEN;
const namespaces: string[] = [];

const factories: [string, () => InboxStore][] = [["memory", () => new MemoryInboxStore()]];
if (redisUrl && redisToken) {
  factories.push([
    "redis",
    () => {
      const namespace = `webchat-test-${randomUUID()}`;
      namespaces.push(namespace);
      return new RedisInboxStore({ url: redisUrl, token: redisToken, namespace });
    },
  ]);
}

afterAll(async () => {
  if (!redisUrl || !redisToken || namespaces.length === 0) return;
  const redis = new Redis({ url: redisUrl, token: redisToken });
  for (const namespace of namespaces) {
    let cursor = "0";
    do {
      const [next, keys] = await redis.scan(cursor, { match: `${namespace}:*`, count: 200 });
      if (keys.length > 0) await redis.del(...keys);
      cursor = String(next);
    } while (cursor !== "0");
  }
});

const ALICE = "U00000000000000000000000000000a11";
const BOB = "U00000000000000000000000000000b0b";
const BASE = 1_764_570_000_000;

function contact(userId: string, firstSeenAt = BASE): Contact {
  return { userId, displayName: userId === ALICE ? "Alice" : "Bob", following: true, firstSeenAt, profileSyncedAt: firstSeenAt };
}

function text(id: string, userId: string, createdAt: number, direction: ChatMessage["direction"] = "inbound"): ChatMessage {
  return { id, userId, direction, createdAt, content: { type: "text", text: id } };
}

describe.each(factories)("%s inbox store", (_name, create) => {
  let store: InboxStore;

  beforeEach(() => {
    store = create();
  });

  it("claims each webhook event once until released", async () => {
    expect(await store.claimEvent("evt-1")).toBe(true);
    expect(await store.claimEvent("evt-1")).toBe(false);
    await store.releaseEvent("evt-1");
    expect(await store.claimEvent("evt-1")).toBe(true);
  });

  it("stores messages once and keeps 18+ digit LINE ids intact", async () => {
    await store.saveContact(contact(ALICE));
    const id = "600123456789012345678";

    expect(await store.addMessage(text(id, ALICE, BASE + 1), { unread: true })).toBe(true);
    expect(await store.addMessage(text(id, ALICE, BASE + 1), { unread: true })).toBe(false);

    const { messages, total } = await store.listMessages(ALICE, 50);
    expect(total).toBe(1);
    expect(messages[0].id).toBe(id);
    expect((await store.getMessage(id))?.id).toBe(id);
  });

  it("returns the newest messages in chronological order", async () => {
    await store.saveContact(contact(ALICE));
    for (const [index, at] of [3, 1, 2, 5, 4].entries()) {
      await store.addMessage(text(`m${index}`, ALICE, BASE + at * 1000));
    }

    const { messages, total } = await store.listMessages(ALICE, 3);
    expect(total).toBe(5);
    expect(messages.map((message) => message.createdAt)).toEqual([BASE + 3000, BASE + 4000, BASE + 5000]);
  });

  it("orders conversations by latest activity with unread counts and the last message", async () => {
    await store.saveContact(contact(ALICE));
    await store.saveContact(contact(BOB));
    await store.addMessage(text("a1", ALICE, BASE + 1000), { unread: true });
    await store.addMessage(text("b1", BOB, BASE + 2000), { unread: true });
    await store.addMessage(text("b2", BOB, BASE + 3000), { unread: true });
    await store.addMessage(text("a2", ALICE, BASE + 4000, "outbound"));

    const conversations = await store.listConversations(10);
    expect(conversations.map((item) => [item.contact.userId, item.unread, item.lastMessage?.id])).toEqual([
      [ALICE, 1, "a2"],
      [BOB, 2, "b2"],
    ]);
    expect(conversations[0].lastActivityAt).toBe(BASE + 4000);
  });

  it("does not move a conversation backwards when an older event arrives late", async () => {
    await store.saveContact(contact(ALICE));
    await store.addMessage(text("new", ALICE, BASE + 5000));
    await store.addMessage(text("late", ALICE, BASE + 1000));

    const [conversation] = await store.listConversations(10);
    expect(conversation.lastActivityAt).toBe(BASE + 5000);
    expect(conversation.lastMessage?.id).toBe("new");
  });

  it("replaces existing messages only", async () => {
    await store.saveContact(contact(ALICE));
    await store.addMessage(text("m1", ALICE, BASE));
    await store.replaceMessage({ ...text("m1", ALICE, BASE), content: { type: "unsent", was: "text" } });
    await store.replaceMessage(text("ghost", ALICE, BASE));

    expect((await store.getMessage("m1"))?.content).toEqual({ type: "unsent", was: "text" });
    expect(await store.getMessage("ghost")).toBeNull();
  });

  it("clears unread counts", async () => {
    await store.saveContact(contact(ALICE));
    await store.addMessage(text("m1", ALICE, BASE), { unread: true });
    await store.markRead(ALICE);
    expect((await store.listConversations(10))[0].unread).toBe(0);
  });
});
