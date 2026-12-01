import type { webhook } from "@line/bot-sdk";

export const USER_ID = "U4af4980629e2f8f7c1a2b3c4d5e6f7a8";

const base = {
  mode: "active" as const,
  deliveryContext: { isRedelivery: false },
  source: { type: "user" as const, userId: USER_ID },
};

export function textEvent(id: string, text: string, timestamp = 1_764_570_000_000): webhook.MessageEvent {
  return {
    ...base,
    type: "message",
    webhookEventId: `evt-${id}`,
    timestamp,
    replyToken: `reply-${id}`,
    message: { type: "text", id, text, quoteToken: `quote-${id}`, markAsReadToken: `read-${id}` },
  };
}

export function followEvent(id: string, timestamp = 1_764_560_000_000): webhook.FollowEvent {
  return {
    ...base,
    type: "follow",
    webhookEventId: `evt-${id}`,
    timestamp,
    replyToken: `reply-${id}`,
    follow: { isUnblocked: false },
  };
}

export function unfollowEvent(id: string, timestamp = 1_764_580_000_000): webhook.UnfollowEvent {
  return { ...base, type: "unfollow", webhookEventId: `evt-${id}`, timestamp };
}

export function unsendEvent(id: string, messageId: string): webhook.UnsendEvent {
  return { ...base, type: "unsend", webhookEventId: `evt-${id}`, timestamp: 1_764_590_000_000, unsend: { messageId } };
}
