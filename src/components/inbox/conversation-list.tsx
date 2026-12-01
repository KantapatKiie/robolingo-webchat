"use client";

import { SearchOutlined } from "@ant-design/icons";
import { Avatar, Input, Segmented } from "antd";
import { memo, useDeferredValue, useMemo, useState } from "react";
import type { Conversation } from "@/domain/chat";
import { formatListTime, previewOf } from "@/lib/client/format";
import styles from "./inbox.module.css";

type Filter = "all" | "unread";

interface ConversationListProps {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (userId: string) => void;
}

const ConversationItem = memo(function ConversationItem({
  conversation,
  selected,
  onSelect,
}: {
  conversation: Conversation;
  selected: boolean;
  onSelect: (userId: string) => void;
}) {
  const { contact, lastMessage, unread, lastActivityAt } = conversation;
  return (
    <li>
      <button
        type="button"
        className={styles.item}
        aria-current={selected || undefined}
        data-unread={unread > 0 || undefined}
        onClick={() => onSelect(contact.userId)}
      >
        <Avatar size={44} src={contact.pictureUrl} className={styles.itemAvatar}>
          {contact.displayName.slice(0, 1)}
        </Avatar>
        <span className={styles.itemBody}>
          <span className={styles.itemTop}>
            <span className={styles.itemName}>{contact.displayName}</span>
            <time className={styles.itemTime} suppressHydrationWarning>
              {formatListTime(lastActivityAt)}
            </time>
          </span>
          <span className={styles.itemBottom}>
            <span className={styles.itemPreview}>
              {contact.following ? previewOf(lastMessage) : "บล็อกบัญชีนี้อยู่"}
            </span>
            {unread > 0 && (
              <span className={styles.unread} aria-label={`ยังไม่อ่าน ${unread} ข้อความ`}>
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </span>
        </span>
      </button>
    </li>
  );
});

export function ConversationList({ conversations, selectedId, onSelect }: ConversationListProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const deferredQuery = useDeferredValue(query.trim().toLocaleLowerCase("th"));
  const unreadCount = conversations.filter((item) => item.unread > 0).length;

  const visible = useMemo(
    () =>
      conversations.filter(
        (item) =>
          (filter === "all" || item.unread > 0) &&
          (!deferredQuery || item.contact.displayName.toLocaleLowerCase("th").includes(deferredQuery)),
      ),
    [conversations, deferredQuery, filter],
  );

  return (
    <div className={styles.list}>
      <div className={styles.listTools}>
        <Input
          prefix={<SearchOutlined aria-hidden />}
          placeholder="ค้นหาชื่อลูกค้า"
          aria-label="ค้นหาชื่อลูกค้า"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          allowClear
          variant="filled"
        />
        <Segmented<Filter>
          block
          value={filter}
          onChange={setFilter}
          options={[
            { label: "ทั้งหมด", value: "all" },
            { label: unreadCount > 0 ? `ยังไม่อ่าน ${unreadCount}` : "ยังไม่อ่าน", value: "unread" },
          ]}
        />
      </div>

      {visible.length > 0 ? (
        <ul className={styles.items} aria-label="รายการแชท">
          {visible.map((conversation) => (
            <ConversationItem
              key={conversation.contact.userId}
              conversation={conversation}
              selected={conversation.contact.userId === selectedId}
              onSelect={onSelect}
            />
          ))}
        </ul>
      ) : (
        <div className={styles.listEmpty}>
          {conversations.length === 0 ? (
            <>
              <strong>ยังไม่มีใครทักมา</strong>
              <span>แชทใหม่จะขึ้นที่นี่อัตโนมัติ ไม่ต้องรีเฟรชหน้า</span>
            </>
          ) : filter === "unread" && !deferredQuery ? (
            <>
              <strong>อ่านครบทุกแชทแล้ว</strong>
              <span>แชทที่มีข้อความใหม่จะขึ้นในแท็บนี้</span>
            </>
          ) : (
            <>
              <strong>ไม่พบลูกค้าชื่อ &ldquo;{query.trim()}&rdquo;</strong>
              <span>ลองค้นด้วยชื่อที่แสดงใน LINE</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
