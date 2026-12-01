import { HTTPFetchError } from "@line/bot-sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";
import { MemoryInboxStore } from "@/lib/store/memory";
import { followEvent, textEvent, unfollowEvent, unsendEvent, USER_ID } from "@/test/fixtures";
import { createInbox, type InboxDeps } from "./service";

function lineError(status: number) {
  return new HTTPFetchError("LINE error", {
    status,
    statusText: "error",
    headers: new Headers(),
    body: JSON.stringify({ message: "boom" }),
  });
}

describe("inbox service", () => {
  let store: MemoryInboxStore;
  let line: { [K in keyof InboxDeps["line"]]: ReturnType<typeof vi.fn> };
  let inbox: ReturnType<typeof createInbox>;

  beforeEach(() => {
    store = new MemoryInboxStore();
    line = {
      getProfile: vi.fn().mockResolvedValue({
        userId: USER_ID,
        displayName: "Mickey",
        pictureUrl: "https://profile.line-scdn.net/abc",
        language: "th",
      }),
      pushMessage: vi.fn().mockResolvedValue({ sentMessages: [{ id: "1", quoteToken: "q" }] }),
      markMessagesAsReadByToken: vi.fn().mockResolvedValue({}),
    };
    inbox = createInbox({ store, line: line as unknown as InboxDeps["line"], now: () => 1_764_600_000_000 });
  });

  it("records inbound text with the sender profile and counts it as unread", async () => {
    await inbox.ingest([textEvent("1001", "สวัสดีครับ")]);

    const [conversation] = await inbox.conversations();
    expect(conversation.contact).toMatchObject({ userId: USER_ID, displayName: "Mickey", following: true });
    expect(conversation.contact).not.toHaveProperty("markAsReadToken");
    expect(conversation.unread).toBe(1);
    expect(conversation.lastMessage?.content).toEqual({ type: "text", text: "สวัสดีครับ" });
  });

  it("ignores redelivered webhook events", async () => {
    await inbox.ingest([textEvent("1001", "hi")]);
    await inbox.ingest([textEvent("1001", "hi")]);

    const thread = await inbox.thread(USER_ID);
    expect(thread.total).toBe(1);
    expect((await inbox.conversations())[0].unread).toBe(1);
  });

  it("releases the event claim when processing fails so LINE can redeliver it", async () => {
    const failing = createInbox({
      store: Object.assign(Object.create(store), { addMessage: vi.fn().mockRejectedValue(new Error("down")) }),
      line: line as unknown as InboxDeps["line"],
    });
    await expect(failing.ingest([textEvent("1001", "hi")])).rejects.toThrow("down");
    expect(await store.claimEvent("evt-1001")).toBe(true);
  });

  it("keeps a placeholder name when the profile cannot be fetched", async () => {
    line.getProfile.mockRejectedValue(lineError(404));
    await inbox.ingest([textEvent("1001", "hi")]);
    expect((await inbox.conversations())[0].contact.displayName).toBe("ผู้ใช้ LINE");
  });

  it("tracks follow and unfollow as system messages", async () => {
    await inbox.ingest([followEvent("f1"), unfollowEvent("u1")]);

    const thread = await inbox.thread(USER_ID);
    expect(thread.contact.following).toBe(false);
    expect(thread.messages.map((message) => message.content.type)).toEqual(["follow", "unfollow"]);
    expect(thread.messages.every((message) => message.direction === "system")).toBe(true);
  });

  it("replaces unsent messages instead of deleting them", async () => {
    await inbox.ingest([textEvent("1001", "oops"), unsendEvent("x1", "1001")]);
    const [message] = (await inbox.thread(USER_ID)).messages;
    expect(message.content).toEqual({ type: "unsent", was: "text" });
  });

  it("pushes replies with the client id as the LINE retry key", async () => {
    await inbox.ingest([textEvent("1001", "hi")]);
    const id = "9f1c3d1e-8a55-4c1e-9f0a-2b7e5d6c4a31";

    const message = await inbox.send(USER_ID, { id, content: { type: "text", text: "ได้เลยครับ" } });

    expect(line.pushMessage).toHaveBeenCalledWith({ to: USER_ID, messages: [{ type: "text", text: "ได้เลยครับ" }] }, id);
    expect(message).toMatchObject({ id, direction: "outbound", content: { type: "text", text: "ได้เลยครับ" } });
    expect((await inbox.thread(USER_ID)).total).toBe(2);
  });

  it("pushes LINE stickers and stores them as sticker messages", async () => {
    await inbox.ingest([textEvent("1001", "hi")]);
    const id = "1b4e28ba-2fa1-4d2b-883f-0016d3cca427";

    const message = await inbox.send(USER_ID, { id, content: { type: "sticker", packageId: "11537", stickerId: "52002734" } });

    expect(line.pushMessage).toHaveBeenCalledWith(
      { to: USER_ID, messages: [{ type: "sticker", packageId: "11537", stickerId: "52002734" }] },
      id,
    );
    expect(message.content).toEqual({ type: "sticker", packageId: "11537", stickerId: "52002734", animated: false });
  });

  it("treats a 409 from LINE as an already accepted retry", async () => {
    await inbox.ingest([textEvent("1001", "hi")]);
    line.pushMessage.mockRejectedValue(lineError(409));

    const message = await inbox.send(USER_ID, { id: "9f1c3d1e-8a55-4c1e-9f0a-2b7e5d6c4a31", content: { type: "text", text: "again" } });
    expect(message.direction).toBe("outbound");
  });

  it("does not push twice for the same client id", async () => {
    await inbox.ingest([textEvent("1001", "hi")]);
    const input = { id: "9f1c3d1e-8a55-4c1e-9f0a-2b7e5d6c4a31", content: { type: "text" as const, text: "once" } };
    await inbox.send(USER_ID, input);
    await inbox.send(USER_ID, input);
    expect(line.pushMessage).toHaveBeenCalledTimes(1);
  });

  it("maps quota errors to a 429 the UI can explain", async () => {
    await inbox.ingest([textEvent("1001", "hi")]);
    line.pushMessage.mockRejectedValue(lineError(429));

    const attempt = inbox.send(USER_ID, { id: "9f1c3d1e-8a55-4c1e-9f0a-2b7e5d6c4a31", content: { type: "text", text: "x" } });
    await expect(attempt).rejects.toBeInstanceOf(AppError);
    await expect(attempt).rejects.toMatchObject({ status: 429, code: "line_quota" });
  });

  it("refuses to send to users who blocked the account", async () => {
    await inbox.ingest([followEvent("f1"), unfollowEvent("u1")]);
    await expect(
      inbox.send(USER_ID, { id: "9f1c3d1e-8a55-4c1e-9f0a-2b7e5d6c4a31", content: { type: "text", text: "x" } }),
    ).rejects.toMatchObject({ code: "contact_unfollowed" });
    expect(line.pushMessage).not.toHaveBeenCalled();
  });

  it("clears unread and forwards the read receipt to LINE once", async () => {
    await inbox.ingest([textEvent("1001", "a"), textEvent("1002", "b", 1_764_570_001_000)]);

    await inbox.markRead(USER_ID);
    await inbox.markRead(USER_ID);

    expect((await inbox.conversations())[0].unread).toBe(0);
    expect(line.markMessagesAsReadByToken).toHaveBeenCalledTimes(1);
    expect(line.markMessagesAsReadByToken).toHaveBeenCalledWith({ markAsReadToken: "read-1002" });
  });
});
