import { createHmac } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { textEvent, USER_ID } from "@/test/fixtures";

const SECRET = "test-channel-secret";

vi.mock("@/lib/line/client", () => ({
  lineClient: () => ({
    getProfile: vi.fn().mockResolvedValue({ userId: USER_ID, displayName: "Mickey" }),
    pushMessage: vi.fn(),
    markMessagesAsReadByToken: vi.fn(),
  }),
}));

function sign(body: string, secret = SECRET) {
  return createHmac("sha256", secret).update(body).digest("base64");
}

function post(body: string, signature?: string) {
  return new Request("http://localhost/api/line/webhook", {
    method: "POST",
    headers: signature ? { "x-line-signature": signature } : {},
    body,
  });
}

describe("POST /api/line/webhook", () => {
  beforeAll(() => {
    vi.stubEnv("LINE_CHANNEL_SECRET", SECRET);
    vi.stubEnv("LINE_CHANNEL_ACCESS_TOKEN", "test-token");
  });

  it("rejects requests without a valid LINE signature", async () => {
    const { POST } = await import("./route");
    const body = JSON.stringify({ destination: "U0", events: [textEvent("1", "hi")] });

    expect((await POST(post(body))).status).toBe(401);
    expect((await POST(post(body, sign(body, "wrong-secret")))).status).toBe(401);
  });

  it("accepts the empty verification call from LINE Developers Console", async () => {
    const { POST } = await import("./route");
    const body = JSON.stringify({ destination: "U0", events: [] });
    expect((await POST(post(body, sign(body)))).status).toBe(200);
  });

  it("stores signed message events", async () => {
    const { POST } = await import("./route");
    const { inbox } = await import("@/lib/inbox");
    const body = JSON.stringify({ destination: "U0", events: [textEvent("2001", "ขอสอบถามคอร์สหน่อยครับ")] });

    const response = await POST(post(body, sign(body)));

    expect(response.status).toBe(200);
    const thread = await inbox().thread(USER_ID);
    expect(thread.messages.at(-1)?.content).toEqual({ type: "text", text: "ขอสอบถามคอร์สหน่อยครับ" });
  });
});
