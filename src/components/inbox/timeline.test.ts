import { describe, expect, it } from "vitest";
import type { ChatMessage } from "@/domain/chat";
import { buildTimeline } from "./timeline";
import type { OutgoingMessage } from "./use-outbox";

const USER = "U4af4980629e2f8f7c1a2b3c4d5e6f7a8";
const NOON = Date.parse("2026-12-01T05:00:00Z");

function message(id: string, direction: ChatMessage["direction"], createdAt: number): ChatMessage {
  return { id, userId: USER, direction, createdAt, content: { type: "text", text: id } };
}

describe("buildTimeline", () => {
  it("inserts a day separator whenever the Bangkok calendar day changes", () => {
    const entries = buildTimeline(
      [message("a", "inbound", NOON - 24 * 60 * 60 * 1000), message("b", "inbound", NOON)],
      [],
    );
    expect(entries.map((entry) => entry.kind)).toEqual(["day", "message", "day", "message"]);
  });

  it("starts a new bubble group on direction change or after five quiet minutes", () => {
    const entries = buildTimeline(
      [
        message("a", "inbound", NOON),
        message("b", "inbound", NOON + 60_000),
        message("c", "outbound", NOON + 120_000),
        message("d", "outbound", NOON + 120_000 + 6 * 60_000),
      ],
      [],
    );
    const starts = entries.flatMap((entry) => (entry.kind === "message" ? [entry.startsGroup] : []));
    expect(starts).toEqual([true, false, true, true]);
  });

  it("shows pending sends once and drops them when the server copy arrives", () => {
    const pending: OutgoingMessage[] = [
      { id: "p1", userId: USER, content: { type: "text", text: "กำลังไป" }, createdAt: NOON + 1, status: "sending" },
      { id: "p2", userId: USER, content: { type: "text", text: "พัง" }, createdAt: NOON + 2, status: "failed", error: "quota" },
    ];
    const entries = buildTimeline([message("a", "inbound", NOON), message("p1", "outbound", NOON + 1)], pending);
    const rows = entries.filter((entry) => entry.kind === "message");

    expect(rows.map((entry) => entry.key)).toEqual(["a", "p1", "p2"]);
    expect(rows.map((entry) => entry.delivery)).toEqual([undefined, undefined, { status: "failed", error: "quota" }]);
  });
});
