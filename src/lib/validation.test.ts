import { describe, expect, it } from "vitest";
import { lineUserId, sendMessageInput } from "./validation";

const id = "1b4e28ba-2fa1-4d2b-883f-0016d3cca427";

describe("sendMessageInput", () => {
  it("trims text and rejects blank or oversized messages", () => {
    expect(sendMessageInput.parse({ id, content: { type: "text", text: "  สวัสดี  " } }).content).toEqual({
      type: "text",
      text: "สวัสดี",
    });
    expect(sendMessageInput.safeParse({ id, content: { type: "text", text: "   " } }).success).toBe(false);
    expect(sendMessageInput.safeParse({ id, content: { type: "text", text: "a".repeat(5001) } }).success).toBe(false);
  });

  it("only accepts stickers LINE allows bots to send", () => {
    expect(sendMessageInput.safeParse({ id, content: { type: "sticker", packageId: "446", stickerId: "1988" } }).success).toBe(
      true,
    );
    const paid = sendMessageInput.safeParse({ id, content: { type: "sticker", packageId: "1", stickerId: "1" } });
    expect(paid.success).toBe(false);
    expect(paid.error?.issues[0].message).toBe("สติกเกอร์นี้ส่งผ่าน LINE Messaging API ไม่ได้");
  });

  it("requires a UUID so it can double as the LINE retry key", () => {
    expect(sendMessageInput.safeParse({ id: "abc", content: { type: "text", text: "hi" } }).success).toBe(false);
  });
});

describe("lineUserId", () => {
  it("matches LINE user ids only", () => {
    expect(lineUserId.safeParse("Ue9d5c46cd33894dca45cbb758f8d11b4").success).toBe(true);
    expect(lineUserId.safeParse("C1234").success).toBe(false);
  });
});
