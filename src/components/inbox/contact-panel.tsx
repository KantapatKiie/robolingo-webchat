"use client";

import { CloseOutlined } from "@ant-design/icons";
import { Avatar, Badge, Button, Typography } from "antd";
import type { PublicContact } from "@/domain/chat";
import { formatFullDate, formatLanguage } from "@/lib/client/format";
import styles from "./inbox.module.css";
import { useThread } from "./use-inbox-data";

interface ContactPanelProps {
  contact: PublicContact;
  onClose?: () => void;
}

export function ContactPanel({ contact, onClose }: ContactPanelProps) {
  const { data } = useThread(contact.userId);

  return (
    <div className={styles.contact}>
      <div className={styles.contactHead}>
        <Avatar size={64} src={contact.pictureUrl}>
          {contact.displayName.slice(0, 1)}
        </Avatar>
        {onClose && <Button type="text" icon={<CloseOutlined />} onClick={onClose} aria-label="ปิดข้อมูลผู้ใช้" />}
      </div>
      <h2 className={styles.contactName}>{contact.displayName}</h2>
      {contact.statusMessage && <p className={styles.contactStatus}>{contact.statusMessage}</p>}

      <dl className={styles.facts}>
        <dt>สถานะ</dt>
        <dd>
          {contact.following ? (
            <Badge status="success" text="เป็นเพื่อนกับบัญชีนี้" />
          ) : (
            <Badge status="error" text="บล็อกบัญชีนี้อยู่" />
          )}
        </dd>
        <dt>ภาษาในแอป LINE</dt>
        <dd>{formatLanguage(contact.language) ?? "ไม่ทราบ"}</dd>
        <dt>ทักครั้งแรก</dt>
        <dd>{formatFullDate(contact.firstSeenAt)}</dd>
        <dt>ข้อความในแชทนี้</dt>
        <dd>{data ? data.total.toLocaleString("th-TH") : "กำลังโหลด"}</dd>
        <dt>LINE user ID</dt>
        <dd>
          <Typography.Text copyable={{ text: contact.userId, tooltips: ["คัดลอก", "คัดลอกแล้ว"] }} ellipsis>
            {contact.userId}
          </Typography.Text>
        </dd>
      </dl>
    </div>
  );
}
