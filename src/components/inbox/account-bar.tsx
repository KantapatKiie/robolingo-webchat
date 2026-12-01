"use client";

import { QrcodeOutlined } from "@ant-design/icons";
import { Avatar, Button, Popover, QRCode } from "antd";
import type { OfficialAccount } from "@/domain/chat";
import styles from "./inbox.module.css";

export function AddFriendCard({ oa }: { oa: OfficialAccount }) {
  return (
    <div className={styles.addFriend}>
      <QRCode value={oa.addFriendUrl} size={152} bordered={false} color="#1F2933" />
      <p>
        สแกนด้วยแอป LINE เพื่อเพิ่ม <strong>{oa.displayName}</strong> เป็นเพื่อน หรือค้นหา ID{" "}
        <strong>{oa.basicId}</strong>
      </p>
      <a href={oa.addFriendUrl} target="_blank" rel="noreferrer">
        เปิดลิงก์เพิ่มเพื่อน
      </a>
    </div>
  );
}

export function AccountBar({ oa }: { oa: OfficialAccount | null }) {
  return (
    <header className={styles.account}>
      <Avatar size={36} src={oa?.pictureUrl} shape="square" className={styles.accountAvatar}>
        {oa?.displayName.slice(0, 1) ?? "L"}
      </Avatar>
      <div className={styles.accountName}>
        <strong>{oa?.displayName ?? "LINE Official Account"}</strong>
        {oa && <span>{oa.basicId}</span>}
      </div>
      {oa && (
        <Popover content={<AddFriendCard oa={oa} />} trigger="click" placement="bottomRight">
          <Button type="text" icon={<QrcodeOutlined />} aria-label="QR เพิ่มเพื่อน" />
        </Popover>
      )}
    </header>
  );
}
