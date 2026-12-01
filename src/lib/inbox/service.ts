import { HTTPFetchError, type LineBotClient, type webhook } from "@line/bot-sdk";
import {
  toMessageContent as fromOutgoing,
  toPublicContact,
  type ChatMessage,
  type OutgoingContent,
  type Contact,
  type Conversation,
  type Thread,
} from "@/domain/chat";
import { AppError, fromLineError } from "@/lib/errors";
import { markAsReadTokenOf, toMessageContent } from "@/lib/line/content";
import type { InboxStore } from "@/lib/store/types";

const PROFILE_TTL_MS = 6 * 60 * 60 * 1000;
const FALLBACK_NAME = "ผู้ใช้ LINE";

export interface InboxDeps {
  store: InboxStore;
  line: Pick<LineBotClient, "getProfile" | "pushMessage" | "markMessagesAsReadByToken">;
  now?: () => number;
}

export function createInbox({ store, line, now = Date.now }: InboxDeps) {
  async function syncContact(
    userId: string,
    options: { at: number; following?: boolean; refresh?: boolean; markAsReadToken?: string },
  ): Promise<Contact> {
    const existing = await store.getContact(userId);
    const timestamp = now();
    const stale = !existing || options.refresh || timestamp - existing.profileSyncedAt > PROFILE_TTL_MS;
    const profile = stale ? await line.getProfile(userId).catch(() => null) : null;

    const contact: Contact = {
      userId,
      displayName: profile?.displayName ?? existing?.displayName ?? FALLBACK_NAME,
      pictureUrl: profile ? profile.pictureUrl : existing?.pictureUrl,
      statusMessage: profile ? profile.statusMessage : existing?.statusMessage,
      language: profile ? profile.language : existing?.language,
      following: options.following ?? existing?.following ?? true,
      firstSeenAt: existing?.firstSeenAt ?? options.at,
      profileSyncedAt: profile ? timestamp : (existing?.profileSyncedAt ?? 0),
      markAsReadToken: options.markAsReadToken ?? existing?.markAsReadToken,
    };
    await store.saveContact(contact);
    return contact;
  }

  async function handleEvent(event: webhook.Event, userId: string) {
    switch (event.type) {
      case "message": {
        await syncContact(userId, { at: event.timestamp, markAsReadToken: markAsReadTokenOf(event.message) });
        await store.addMessage(
          {
            id: event.message.id,
            userId,
            direction: "inbound",
            content: toMessageContent(event.message),
            createdAt: event.timestamp,
          },
          { unread: true },
        );
        return;
      }
      case "follow": {
        await syncContact(userId, { at: event.timestamp, following: true, refresh: true });
        await store.addMessage({
          id: event.webhookEventId,
          userId,
          direction: "system",
          content: { type: "follow", unblocked: event.follow.isUnblocked },
          createdAt: event.timestamp,
        });
        return;
      }
      case "unfollow": {
        await syncContact(userId, { at: event.timestamp, following: false });
        await store.addMessage({
          id: event.webhookEventId,
          userId,
          direction: "system",
          content: { type: "unfollow" },
          createdAt: event.timestamp,
        });
        return;
      }
      case "unsend": {
        const original = await store.getMessage(event.unsend.messageId);
        if (original?.userId === userId && original.content.type !== "unsent") {
          await store.replaceMessage({ ...original, content: { type: "unsent", was: original.content.type } });
        }
        return;
      }
    }
  }

  return {
    async ingest(events: webhook.Event[]) {
      for (const event of events) {
        const userId = event.source?.type === "user" ? event.source.userId : undefined;
        if (!userId) continue;
        if (!(await store.claimEvent(event.webhookEventId))) continue;
        try {
          await handleEvent(event, userId);
        } catch (error) {
          await store.releaseEvent(event.webhookEventId);
          throw error;
        }
      }
    },

    async send(userId: string, input: { id: string; content: OutgoingContent }): Promise<ChatMessage> {
      const contact = await store.getContact(userId);
      if (!contact) throw new AppError(404, "contact_not_found", "ไม่พบผู้ใช้นี้ในกล่องข้อความ");
      if (!contact.following) {
        throw new AppError(409, "contact_unfollowed", "ผู้ใช้บล็อกบัญชีนี้อยู่ ส่งข้อความไม่ได้จนกว่าจะเพิ่มเพื่อนอีกครั้ง");
      }

      const duplicate = await store.getMessage(input.id);
      if (duplicate) return duplicate;

      try {
        await line.pushMessage({ to: userId, messages: [input.content] }, input.id);
      } catch (error) {
        if (!(error instanceof HTTPFetchError && error.status === 409)) throw fromLineError(error);
      }

      const message: ChatMessage = {
        id: input.id,
        userId,
        direction: "outbound",
        content: fromOutgoing(input.content),
        createdAt: now(),
      };
      await store.addMessage(message);
      return message;
    },

    async markRead(userId: string) {
      await store.markRead(userId);
      const contact = await store.getContact(userId);
      if (!contact?.markAsReadToken) return;
      await line.markMessagesAsReadByToken({ markAsReadToken: contact.markAsReadToken }).catch(() => undefined);
      await store.saveContact({ ...contact, markAsReadToken: undefined });
    },

    async conversations(limit = 100): Promise<Conversation[]> {
      const records = await store.listConversations(limit);
      return records.map((record) => ({ ...record, contact: toPublicContact(record.contact) }));
    },

    async thread(userId: string, limit = 200): Promise<Thread> {
      const contact = await store.getContact(userId);
      if (!contact) throw new AppError(404, "contact_not_found", "ไม่พบผู้ใช้นี้ในกล่องข้อความ");
      const { messages, total } = await store.listMessages(userId, limit);
      return { contact: toPublicContact(contact), messages, total };
    },
  };
}

export type Inbox = ReturnType<typeof createInbox>;
