"use client";

import { Drawer } from "antd";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import type { Conversation, OfficialAccount } from "@/domain/chat";
import { AccountBar, AddFriendCard } from "./account-bar";
import { ContactPanel } from "./contact-panel";
import { ConversationList } from "./conversation-list";
import styles from "./inbox.module.css";
import { ThreadView } from "./thread-view";
import { useConversations, useMarkRead, useSessionGuard, useUnreadTitle } from "./use-inbox-data";
import { useOutbox } from "./use-outbox";

const TITLE = "Robolingo Webchat";
const WIDE_QUERY = "(min-width: 1200px)";

interface InboxProps {
  oa: OfficialAccount | null;
  initialConversations: Conversation[];
  canSignOut: boolean;
}

export function Inbox({ oa, initialConversations, canSignOut }: InboxProps) {
  const selectedId = useSearchParams().get("c");
  const { data: conversations = initialConversations, error } = useConversations(initialConversations);
  const outbox = useOutbox();
  const [panelOpen, setPanelOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const selected = conversations.find((item) => item.contact.userId === selectedId) ?? null;

  useSessionGuard(error);
  useUnreadTitle(conversations, TITLE);
  useMarkRead(selected ? selected.contact.userId : null, selected?.unread ?? 0);

  const select = useCallback((userId: string | null) => {
    window.history.pushState(null, "", userId ? `?c=${userId}` : window.location.pathname);
    setDrawerOpen(false);
  }, []);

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
        <AccountBar oa={oa} canSignOut={canSignOut} />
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
          <div className={styles.idle}>
            {conversations.length === 0 && oa ? (
              <>
                <h1>รอข้อความแรกจากลูกค้า</h1>
                <p>เมื่อมีคนทักบัญชี LINE นี้ แชทจะขึ้นในรายการด้านซ้ายภายในไม่กี่วินาที</p>
                <AddFriendCard oa={oa} />
              </>
            ) : (
              <>
                <h1>เลือกแชทที่ต้องการตอบ</h1>
                <p>
                  มีแชทจากลูกค้า {conversations.length.toLocaleString("th-TH")} คน
                  {conversations.some((item) => item.unread > 0) ? " บางแชทยังไม่ได้อ่าน" : " อ่านครบทุกแชทแล้ว"}
                </p>
              </>
            )}
          </div>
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
