"use client";

import { QRCode } from "antd";
import type { Conversation, OfficialAccount } from "@/domain/chat";
import styles from "./inbox.module.css";

interface IdleViewProps {
  oa: OfficialAccount | null;
  conversations: Conversation[];
}

export function IdleView({ oa, conversations }: IdleViewProps) {
  if (conversations.length === 0 && oa) {
    return (
      <div className={styles.idle}>
        <section className={styles.idlePanel} aria-labelledby="idle-title">
          <div className={styles.idleQr}>
            <QRCode value={oa.addFriendUrl} size={168} bordered={false} color="#1F2933" />
            <span>{oa.basicId}</span>
          </div>
          <div className={styles.idleBody}>
            <h1 id="idle-title">รอข้อความแรกจากลูกค้า</h1>
            <ol className={styles.steps}>
              <li>
                สแกน QR หรือค้นหา <strong>{oa.basicId}</strong> ในแอป LINE แล้วกดเพิ่มเพื่อน
              </li>
              <li>
                ส่งข้อความอะไรก็ได้ถึง <strong>{oa.displayName}</strong>
              </li>
              <li>แชทจะขึ้นในรายการด้านซ้ายภายในไม่กี่วินาที เลือกแล้วตอบกลับได้ทันที</li>
            </ol>
            <a className={styles.idleLink} href={oa.addFriendUrl} target="_blank" rel="noreferrer">
              เปิดลิงก์เพิ่มเพื่อนบนมือถือ
            </a>
          </div>
        </section>
      </div>
    );
  }

  const unread = conversations.reduce((sum, item) => sum + item.unread, 0);
  return (
    <div className={styles.idle}>
      <section className={styles.idleNote}>
        <h1>เลือกแชทที่ต้องการตอบ</h1>
        <p>
          ลูกค้า {conversations.length.toLocaleString("th-TH")} คน
          {unread > 0 ? `, ยังไม่ได้อ่าน ${unread.toLocaleString("th-TH")} ข้อความ` : ", อ่านครบทุกแชทแล้ว"}
        </p>
      </section>
    </div>
  );
}
