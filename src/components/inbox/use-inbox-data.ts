"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import useSWR, { useSWRConfig } from "swr";
import type { Conversation, Thread } from "@/domain/chat";
import { api, ApiError, endpoints } from "@/lib/client/api";

const LIST_INTERVAL_MS = 3000;
const THREAD_INTERVAL_MS = 2000;

export function useSessionGuard(error: unknown) {
  const router = useRouter();
  useEffect(() => {
    if (error instanceof ApiError && error.code === "unauthenticated") {
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    }
  }, [error, router]);
}

export function useConversations(fallbackData: Conversation[]) {
  return useSWR<Conversation[]>(endpoints.conversations, api.get, {
    fallbackData,
    refreshInterval: LIST_INTERVAL_MS,
    refreshWhenHidden: false,
    revalidateOnMount: false,
  });
}

export function useThread(userId: string | null) {
  return useSWR<Thread>(userId ? endpoints.thread(userId) : null, api.get, {
    refreshInterval: THREAD_INTERVAL_MS,
    refreshWhenHidden: false,
  });
}

export function useMarkRead(userId: string | null, unread: number) {
  const { mutate } = useSWRConfig();
  const inFlight = useRef(false);

  useEffect(() => {
    if (!userId || unread === 0) return;

    const markRead = () => {
      if (document.visibilityState !== "visible" || inFlight.current) return;
      inFlight.current = true;
      void mutate<Conversation[]>(
        endpoints.conversations,
        async (items) => {
          await api.markRead(userId);
          return items?.map((item) => (item.contact.userId === userId ? { ...item, unread: 0 } : item));
        },
        {
          optimisticData: (items) =>
            items?.map((item) => (item.contact.userId === userId ? { ...item, unread: 0 } : item)) ?? [],
          rollbackOnError: true,
          revalidate: false,
        },
      ).finally(() => {
        inFlight.current = false;
      });
    };

    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [mutate, unread, userId]);
}

export function useUnreadTitle(conversations: Conversation[], baseTitle: string) {
  const unread = conversations.reduce((sum, item) => sum + item.unread, 0);
  useEffect(() => {
    document.title = unread > 0 ? `(${unread}) ${baseTitle}` : baseTitle;
  }, [baseTitle, unread]);
}
