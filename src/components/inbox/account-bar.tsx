"use client";

import { LogoutOutlined, QrcodeOutlined } from "@ant-design/icons";
import { Avatar, Button, Popover, QRCode, Tooltip } from "antd";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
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

interface AccountBarProps {
  oa: OfficialAccount | null;
  user: string | null;
  online: boolean;
}

export function AccountBar({ oa, user, online }: AccountBarProps) {
  const router = useRouter();

  const signOut = async () => {
    await api.logout().catch(() => undefined);
    router.replace("/login");
  };

  return (
    <header className={styles.account}>
      <Avatar size={36} src={oa?.pictureUrl} shape="square" className={styles.accountAvatar}>
        {oa?.displayName.slice(0, 1) ?? "L"}
      </Avatar>
      <div className={styles.accountName}>
        <strong>{oa?.displayName ?? "LINE Official Account"}</strong>
        <span className={styles.connection} data-online={online || undefined}>
          {online ? "เชื่อมต่อแล้ว" : "กำลังเชื่อมต่อใหม่"}
          {oa && ` ${oa.basicId}`}
        </span>
      </div>
      {oa && (
        <Popover content={<AddFriendCard oa={oa} />} trigger="click" placement="bottomRight">
          <Button type="text" icon={<QrcodeOutlined />} aria-label="QR เพิ่มเพื่อน" />
        </Popover>
      )}
      {user && (
        <Tooltip title={`ออกจากระบบ (${user})`}>
          <Button type="text" icon={<LogoutOutlined />} onClick={signOut} aria-label="ออกจากระบบ" />
        </Tooltip>
      )}
    </header>
  );
}
