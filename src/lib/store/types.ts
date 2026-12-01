import type { ChatMessage, Contact } from "@/domain/chat";

export interface ConversationRecord {
  contact: Contact;
  lastMessage: ChatMessage | null;
  unread: number;
  lastActivityAt: number;
}

export interface InboxStore {
  ping(): Promise<void>;
  claimEvent(eventId: string): Promise<boolean>;
  releaseEvent(eventId: string): Promise<void>;
  getContact(userId: string): Promise<Contact | null>;
  saveContact(contact: Contact): Promise<void>;
  addMessage(message: ChatMessage, options?: { unread?: boolean }): Promise<boolean>;
  getMessage(id: string): Promise<ChatMessage | null>;
  replaceMessage(message: ChatMessage): Promise<void>;
  listMessages(userId: string, limit: number): Promise<{ messages: ChatMessage[]; total: number }>;
  listConversations(limit: number): Promise<ConversationRecord[]>;
  markRead(userId: string): Promise<void>;
}
