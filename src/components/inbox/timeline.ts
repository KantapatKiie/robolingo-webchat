import { toMessageContent, type ChatMessage } from "@/domain/chat";
import { dayKey } from "@/lib/client/format";
import type { OutgoingMessage } from "./use-outbox";

const GROUP_GAP_MS = 5 * 60 * 1000;

export type Delivery = { status: "sending" } | { status: "failed"; error?: string };

export type TimelineEntry =
  | { kind: "day"; key: string; timestamp: number }
  | { kind: "system"; key: string; message: ChatMessage }
  | { kind: "message"; key: string; message: ChatMessage; startsGroup: boolean; delivery?: Delivery };

function fromOutgoing(item: OutgoingMessage): ChatMessage {
  return {
    id: item.id,
    userId: item.userId,
    direction: "outbound",
    content: toMessageContent(item.content),
    createdAt: item.createdAt,
  };
}

export function buildTimeline(messages: ChatMessage[], pending: OutgoingMessage[]): TimelineEntry[] {
  const known = new Set(messages.map((message) => message.id));
  const deliveries = new Map<string, Delivery>();
  const merged = [...messages];

  for (const item of pending) {
    if (known.has(item.id)) continue;
    deliveries.set(item.id, item.status === "failed" ? { status: "failed", error: item.error } : { status: "sending" });
    merged.push(fromOutgoing(item));
  }
  merged.sort((a, b) => a.createdAt - b.createdAt);

  const entries: TimelineEntry[] = [];
  let currentDay = "";
  let previous: ChatMessage | null = null;

  for (const message of merged) {
    const day = dayKey(message.createdAt);
    if (day !== currentDay) {
      entries.push({ kind: "day", key: `day-${day}`, timestamp: message.createdAt });
      currentDay = day;
      previous = null;
    }

    if (message.direction === "system") {
      entries.push({ kind: "system", key: message.id, message });
      previous = null;
      continue;
    }

    const startsGroup =
      !previous || previous.direction !== message.direction || message.createdAt - previous.createdAt > GROUP_GAP_MS;
    entries.push({ kind: "message", key: message.id, message, startsGroup, delivery: deliveries.get(message.id) });
    previous = message;
  }

  return entries;
}
