"use client";

import { Drawer } from "antd";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import type { Conversation, OfficialAccount } from "@/domain/chat";
import { AccountBar } from "./account-bar";
import { ContactPanel } from "./contact-panel";
import { ConversationList } from "./conversation-list";
import { IdleView } from "./idle-view";
import styles from "./inbox.module.css";
import { ThreadView } from "./thread-view";
import { useAlertPreference, useNewMessageAlerts } from "./use-alerts";
import { useConversations, useMarkRead, useSessionGuard, useUnreadTitle } from "./use-inbox-data";
import { useOutbox } from "./use-outbox";

const TITLE = "Robolingo Webchat";
const WIDE_QUERY = "(min-width: 1200px)";

interface InboxProps {
  oa: OfficialAccount | null;
  initialConversations: Conversation[];
  user: string | null;
}

export function Inbox({ oa, initialConversations, user }: InboxProps) {
  const selectedId = useSearchParams().get("c");
  const { data: conversations = initialConversations, error } = useConversations(initialConversations);
  const outbox = useOutbox();
  const [panelOpen, setPanelOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const selected = conversations.find((item) => item.contact.userId === selectedId) ?? null;

  useSessionGuard(error);
  const alerts = useAlertPreference();
  useUnreadTitle(conversations, TITLE);
  useMarkRead(selected ? selected.contact.userId : null, selected?.unread ?? 0);

  const select = useCallback((userId: string | null) => {
    window.history.pushState(null, "", userId ? `?c=${userId}` : window.location.pathname);
    setDrawerOpen(false);
  }, []);

  useNewMessageAlerts(conversations, alerts.enabled, select);

  const toggleProfile = useCallback(() => {
    if (window.matchMedia(WIDE_QUERY).matches) setPanelOpen((open) => !open);
    else setDrawerOpen(true);
  }, []);

  return (
    <div
      className={styles.shell}
      data-view={selectedId ? "thread" : "list"}
      data-panel={selected && panelOpen ? "open" : "closed"}
    >
      <aside className={styles.sidebar}>
        <AccountBar oa={oa} user={user} online={!error} alerts={alerts} />
        <ConversationList conversations={conversations} selectedId={selectedId} onSelect={select} />
      </aside>

      <main className={styles.main}>
        {selectedId ? (
          <ThreadView
            key={selectedId}
            userId={selectedId}
            conversation={selected}
            outbox={outbox}
            draft={drafts[selectedId] ?? ""}
            onDraftChange={(value) => setDrafts((current) => ({ ...current, [selectedId]: value }))}
            onBack={() => select(null)}
            onToggleProfile={toggleProfile}
          />
        ) : (
          <IdleView oa={oa} conversations={conversations} />
        )}
      </main>

      {selected && panelOpen && (
        <aside className={styles.profile} aria-label="ข้อมูลผู้ใช้">
          <ContactPanel contact={selected.contact} onClose={() => setPanelOpen(false)} />
        </aside>
      )}

      <Drawer
        open={drawerOpen && Boolean(selected)}
        onClose={() => setDrawerOpen(false)}
        placement="right"
        size={320}
        closable={false}
        styles={{ body: { padding: 0 } }}
      >
        {selected && <ContactPanel contact={selected.contact} onClose={() => setDrawerOpen(false)} />}
      </Drawer>
    </div>
  );
}
