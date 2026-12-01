"use client";

import { ArrowDownOutlined, ArrowLeftOutlined, IdcardOutlined } from "@ant-design/icons";
import { Avatar, Button, Result, Skeleton } from "antd";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Conversation } from "@/domain/chat";
import { ApiError } from "@/lib/client/api";
import { formatDayLabel, describeContent, formatClock } from "@/lib/client/format";
import { Composer } from "./composer";
import styles from "./inbox.module.css";
import { MessageRow } from "./message-row";
import { buildTimeline } from "./timeline";
import { useThread } from "./use-inbox-data";
import type { useOutbox } from "./use-outbox";

const STICK_THRESHOLD_PX = 120;

interface ThreadViewProps {
  userId: string;
  conversation: Conversation | null;
  outbox: ReturnType<typeof useOutbox>;
  draft: string;
  onDraftChange: (value: string) => void;
  onBack: () => void;
  onToggleProfile: () => void;
}

export function ThreadView({
  userId,
  conversation,
  outbox,
  draft,
  onDraftChange,
  onBack,
  onToggleProfile,
}: ThreadViewProps) {
  const { data, error } = useThread(userId);
  const contact = data?.contact ?? conversation?.contact;
  const pending = outbox.pendingFor(userId);
  const entries = useMemo(() => buildTimeline(data?.messages ?? [], pending), [data?.messages, pending]);

  const scroller = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const seenCount = useRef(0);
  const [unseen, setUnseen] = useState(0);

  const scrollToEnd = useCallback((behavior: ScrollBehavior) => {
    const node = scroller.current;
    if (node) node.scrollTo({ top: node.scrollHeight, behavior });
    pinned.current = true;
    setUnseen(0);
  }, []);

  useLayoutEffect(() => {
    const count = entries.length;
    if (count === 0) return;
    const firstPaint = seenCount.current === 0;
    const grew = count > seenCount.current;
    const last = entries[count - 1];
    const ownMessage = last.kind === "message" && last.message.direction === "outbound";
    seenCount.current = count;

    if (firstPaint || (grew && (pinned.current || ownMessage))) {
      scrollToEnd(firstPaint ? "instant" : "smooth");
    } else if (grew) {
      setUnseen((value) => value + 1);
    }
  }, [entries, scrollToEnd]);

  const handleScroll = () => {
    const node = scroller.current;
    if (!node) return;
    pinned.current = node.scrollHeight - node.scrollTop - node.clientHeight < STICK_THRESHOLD_PX;
    if (pinned.current) setUnseen(0);
  };

  if (error instanceof ApiError && error.status === 404) {
    return (
      <div className={styles.threadEmpty}>
        <Result status="404" title="ไม่พบแชทนี้" subTitle="ผู้ใช้นี้ยังไม่เคยทักบัญชี LINE OA นี้" />
        <Button onClick={onBack}>กลับไปที่รายการแชท</Button>
      </div>
    );
  }

  return (
    <section className={styles.thread} aria-label={contact ? `แชทกับ ${contact.displayName}` : "แชท"}>
      <header className={styles.threadHeader}>
        <Button className={styles.backButton} type="text" icon={<ArrowLeftOutlined />} onClick={onBack} aria-label="กลับไปที่รายการแชท" />
        {contact ? (
          <>
            <Avatar size={36} src={contact.pictureUrl}>
              {contact.displayName.slice(0, 1)}
            </Avatar>
            <div className={styles.threadTitle}>
              <h1>{contact.displayName}</h1>
              <p>{contact.following ? "เป็นเพื่อนกับบัญชีนี้" : "บล็อกบัญชีนี้อยู่"}</p>
            </div>
          </>
        ) : (
          <Skeleton avatar={{ size: 36 }} title={{ width: 140 }} paragraph={false} active />
        )}
        <Button type="text" icon={<IdcardOutlined />} onClick={onToggleProfile} aria-label="ข้อมูลผู้ใช้">
          <span className={styles.hideOnSmall}>ข้อมูลผู้ใช้</span>
        </Button>
      </header>

      <div className={styles.canvas} ref={scroller} onScroll={handleScroll}>
        {!data && !error && (
          <div className={styles.canvasLoading}>
            <Skeleton active paragraph={{ rows: 4 }} title={false} />
          </div>
        )}
        {error && !(error instanceof ApiError && error.status === 404) && (
          <p className={styles.pill} role="alert">
            โหลดข้อความไม่สำเร็จ {error instanceof Error ? error.message : ""}
          </p>
        )}
        {contact && (
          <ol className={styles.timeline}>
            {entries.map((entry) => {
              if (entry.kind === "day") {
                return (
                  <li key={entry.key} className={styles.daySeparator}>
                    <span className={styles.pill} suppressHydrationWarning>
                      {formatDayLabel(entry.timestamp)}
                    </span>
                  </li>
                );
              }
              if (entry.kind === "system") {
                return (
                  <li key={entry.key} className={styles.daySeparator}>
                    <span className={styles.pill}>
                      {contact.displayName} {describeContent(entry.message.content)} {formatClock(entry.message.createdAt)}
                    </span>
                  </li>
                );
              }
              return (
                <MessageRow
                  key={entry.key}
                  message={entry.message}
                  contact={contact}
                  startsGroup={entry.startsGroup}
                  delivery={entry.delivery}
                  onRetry={outbox.retry}
                  onDiscard={outbox.discard}
                />
              );
            })}
          </ol>
        )}
        {data && data.messages.length === 0 && pending.length === 0 && (
          <p className={styles.pill}>ยังไม่มีข้อความ เริ่มทักได้เลย</p>
        )}
      </div>

      {unseen > 0 && (
        <Button className={styles.jumpButton} shape="round" icon={<ArrowDownOutlined />} onClick={() => scrollToEnd("smooth")}>
          ข้อความใหม่ {unseen}
        </Button>
      )}

      {contact && (
        <Composer
          contact={contact}
          value={draft}
          onChange={onDraftChange}
          onSend={(content) => outbox.send(userId, content)}
        />
      )}
    </section>
  );
}
