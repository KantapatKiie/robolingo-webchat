export type MediaSource =
  | { provider: "line" }
  | { provider: "external"; url: string; previewUrl?: string };

export type MessageContent =
  | { type: "text"; text: string }
  | { type: "sticker"; packageId: string; stickerId: string; animated: boolean; keywords?: string[] }
  | { type: "image"; source: MediaSource }
  | { type: "video"; source: MediaSource; durationMs?: number }
  | { type: "audio"; source: MediaSource; durationMs?: number }
  | { type: "file"; fileName: string; fileSize: number }
  | { type: "location"; title?: string; address?: string; latitude: number; longitude: number }
  | { type: "follow"; unblocked: boolean }
  | { type: "unfollow" }
  | { type: "unsent"; was: MessageContent["type"] }
  | { type: "unsupported"; original: string };

export type MessageDirection = "inbound" | "outbound" | "system";

export interface ChatMessage {
  id: string;
  userId: string;
  direction: MessageDirection;
  content: MessageContent;
  createdAt: number;
}

export interface Contact {
  userId: string;
  displayName: string;
  pictureUrl?: string;
  statusMessage?: string;
  language?: string;
  following: boolean;
  firstSeenAt: number;
  profileSyncedAt: number;
  markAsReadToken?: string;
}

export type PublicContact = Omit<Contact, "markAsReadToken">;

export interface Conversation {
  contact: PublicContact;
  lastMessage: ChatMessage | null;
  unread: number;
  lastActivityAt: number;
}

export interface Thread {
  contact: PublicContact;
  messages: ChatMessage[];
  total: number;
}

export interface OfficialAccount {
  basicId: string;
  displayName: string;
  pictureUrl?: string;
  addFriendUrl: string;
}

export type OutgoingContent =
  | { type: "text"; text: string }
  | { type: "sticker"; packageId: string; stickerId: string };

export function toMessageContent(content: OutgoingContent): MessageContent {
  return content.type === "text" ? content : { ...content, animated: false };
}

export const TEXT_LIMIT = 5000;

export function toPublicContact(contact: Contact): PublicContact {
  const publicContact: PublicContact & { markAsReadToken?: string } = { ...contact };
  delete publicContact.markAsReadToken;
  return publicContact;
}
