"use client";

import { useCallback, useState } from "react";
import { useSWRConfig } from "swr";
import type { ChatMessage, Conversation, OutgoingContent, Thread } from "@/domain/chat";
import { api, ApiError, endpoints } from "@/lib/client/api";

export interface OutgoingMessage {
  id: string;
  userId: string;
  content: OutgoingContent;
  createdAt: number;
  status: "sending" | "failed";
  error?: string;
}

function appendMessage(thread: Thread | undefined, message: ChatMessage) {
  if (!thread || thread.messages.some((item) => item.id === message.id)) return thread;
  return { ...thread, messages: [...thread.messages, message], total: thread.total + 1 };
}

function bumpConversation(conversations: Conversation[] | undefined, message: ChatMessage) {
  if (!conversations) return conversations;
  return conversations
    .map((item) =>
      item.contact.userId === message.userId
        ? { ...item, lastMessage: message, lastActivityAt: Math.max(item.lastActivityAt, message.createdAt) }
        : item,
    )
    .sort((a, b) => b.lastActivityAt - a.lastActivityAt);
}

export function useOutbox() {
  const { mutate } = useSWRConfig();
  const [queue, setQueue] = useState<OutgoingMessage[]>([]);

  const deliver = useCallback(
    async (draft: OutgoingMessage) => {
      setQueue((items) => items.map((item) => (item.id === draft.id ? { ...item, status: "sending" } : item)));
      try {
        const message = await api.send(draft.userId, { id: draft.id, content: draft.content });
        await Promise.all([
          mutate<Thread>(endpoints.thread(draft.userId), (thread) => appendMessage(thread, message), {
            revalidate: false,
          }),
          mutate<Conversation[]>(endpoints.conversations, (items) => bumpConversation(items, message), {
            revalidate: false,
          }),
        ]);
        setQueue((items) => items.filter((item) => item.id !== draft.id));
      } catch (error) {
        const reason = error instanceof ApiError ? error.message : "ส่งไม่สำเร็จ";
        setQueue((items) =>
          items.map((item) => (item.id === draft.id ? { ...item, status: "failed", error: reason } : item)),
        );
      }
    },
    [mutate],
  );

  const send = useCallback(
    (userId: string, content: OutgoingContent) => {
      const draft: OutgoingMessage = {
        id: crypto.randomUUID(),
        userId,
        content,
        createdAt: Date.now(),
        status: "sending",
      };
      setQueue((items) => [...items, draft]);
      void deliver(draft);
    },
    [deliver],
  );

  const retry = useCallback(
    (id: string) => {
      const draft = queue.find((item) => item.id === id);
      if (draft) void deliver(draft);
    },
    [deliver, queue],
  );

  const discard = useCallback((id: string) => {
    setQueue((items) => items.filter((item) => item.id !== id));
  }, []);

  const pendingFor = useCallback((userId: string) => queue.filter((item) => item.userId === userId), [queue]);

  return { send, retry, discard, pendingFor };
}
