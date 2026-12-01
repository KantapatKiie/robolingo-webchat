import type { ChatMessage, Contact } from "@/domain/chat";
import type { ConversationRecord, InboxStore } from "./types";

export class MemoryInboxStore implements InboxStore {
  private readonly events = new Set<string>();
  private readonly contacts = new Map<string, Contact>();
  private readonly messages = new Map<string, ChatMessage>();
  private readonly threads = new Map<string, Set<string>>();
  private readonly unread = new Map<string, number>();
  private readonly activity = new Map<string, number>();

  async ping() {}

  async claimEvent(eventId: string) {
    if (this.events.has(eventId)) return false;
    this.events.add(eventId);
    return true;
  }

  async releaseEvent(eventId: string) {
    this.events.delete(eventId);
  }

  async getContact(userId: string) {
    return this.contacts.get(userId) ?? null;
  }

  async saveContact(contact: Contact) {
    this.contacts.set(contact.userId, contact);
    if (!this.activity.has(contact.userId)) this.activity.set(contact.userId, contact.firstSeenAt);
  }

  async addMessage(message: ChatMessage, options: { unread?: boolean } = {}) {
    if (this.messages.has(message.id)) return false;
    this.messages.set(message.id, message);
    const thread = this.threads.get(message.userId) ?? new Set<string>();
    thread.add(message.id);
    this.threads.set(message.userId, thread);
    this.activity.set(message.userId, Math.max(this.activity.get(message.userId) ?? 0, message.createdAt));
    if (options.unread) this.unread.set(message.userId, (this.unread.get(message.userId) ?? 0) + 1);
    return true;
  }

  async getMessage(id: string) {
    return this.messages.get(id) ?? null;
  }

  async replaceMessage(message: ChatMessage) {
    if (this.messages.has(message.id)) this.messages.set(message.id, message);
  }

  async listMessages(userId: string, limit: number) {
    const all = this.sortedThread(userId);
    return { messages: all.slice(-limit), total: all.length };
  }

  async listConversations(limit: number) {
    return [...this.activity.entries()]
      .sort(([, a], [, b]) => b - a)
      .slice(0, limit)
      .flatMap(([userId, lastActivityAt]): ConversationRecord[] => {
        const contact = this.contacts.get(userId);
        if (!contact) return [];
        return [
          {
            contact,
            lastMessage: this.sortedThread(userId).at(-1) ?? null,
            unread: this.unread.get(userId) ?? 0,
            lastActivityAt,
          },
        ];
      });
  }

  async markRead(userId: string) {
    this.unread.delete(userId);
  }

  private sortedThread(userId: string) {
    return [...(this.threads.get(userId) ?? [])]
      .map((id) => this.messages.get(id))
      .filter((message): message is ChatMessage => Boolean(message))
      .sort((a, b) => a.createdAt - b.createdAt);
  }
}
