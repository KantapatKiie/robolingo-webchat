"use client";

import { Avatar, Button } from "antd";
import { memo } from "react";
import type { ChatMessage, PublicContact } from "@/domain/chat";
import { formatClock } from "@/lib/client/format";
import styles from "./inbox.module.css";
import { isBareContent, MessageContent } from "./message-content";
import type { Delivery } from "./timeline";

interface MessageRowProps {
  message: ChatMessage;
  contact: PublicContact;
  startsGroup: boolean;
  delivery?: Delivery;
  onRetry: (id: string) => void;
  onDiscard: (id: string) => void;
}

function Meta({ message, delivery }: { message: ChatMessage; delivery?: Delivery }) {
  if (delivery?.status === "sending") return <span className={styles.meta}>กำลังส่ง</span>;
  if (delivery?.status === "failed") return <span className={`${styles.meta} ${styles.metaFailed}`}>ส่งไม่สำเร็จ</span>;
  return (
    <time className={styles.meta} dateTime={new Date(message.createdAt).toISOString()} suppressHydrationWarning>
      {formatClock(message.createdAt)}
    </time>
  );
}

export const MessageRow = memo(function MessageRow({
  message,
  contact,
  startsGroup,
  delivery,
  onRetry,
  onDiscard,
}: MessageRowProps) {
  const inbound = message.direction === "inbound";
  const bare = isBareContent(message.content);

  return (
    <li
      className={styles.row}
      data-direction={message.direction}
      data-start={startsGroup || undefined}
      data-pending={delivery?.status}
    >
      {inbound && (
        <span className={styles.rowAvatar} aria-hidden>
          {startsGroup && (
            <Avatar size={34} src={contact.pictureUrl}>
              {contact.displayName.slice(0, 1)}
            </Avatar>
          )}
        </span>
      )}
      <div className={styles.rowBody}>
        <div className={styles.bubbleLine}>
          <div className={styles.bubble} data-bare={bare || undefined} data-tail={(startsGroup && !bare) || undefined}>
            <MessageContent message={message} />
          </div>
          <Meta message={message} delivery={delivery} />
        </div>
        {delivery?.status === "failed" && (
          <div className={styles.failure} role="alert">
            <span>{delivery.error}</span>
            <Button size="small" type="link" onClick={() => onRetry(message.id)}>
              ส่งอีกครั้ง
            </Button>
            <Button size="small" type="link" danger onClick={() => onDiscard(message.id)}>
              ลบ
            </Button>
          </div>
        )}
      </div>
    </li>
  );
});
