"use client";

import { BellFilled, BellOutlined, LogoutOutlined, QrcodeOutlined, UserOutlined } from "@ant-design/icons";
import { Avatar, Button, Dropdown, Popover, QRCode, Tooltip } from "antd";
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
  alerts: { enabled: boolean; setEnabled: (next: boolean) => Promise<void> };
}

export function AccountBar({ oa, user, online, alerts }: AccountBarProps) {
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
      <Tooltip title={alerts.enabled ? "ปิดเสียงแจ้งเตือนข้อความใหม่" : "เปิดเสียงแจ้งเตือนข้อความใหม่"}>
        <Button
          type="text"
          icon={alerts.enabled ? <BellFilled /> : <BellOutlined />}
          aria-pressed={alerts.enabled}
          aria-label="แจ้งเตือนข้อความใหม่"
          className={alerts.enabled ? styles.bellOn : undefined}
          onClick={() => void alerts.setEnabled(!alerts.enabled)}
        />
      </Tooltip>
      {oa && (
        <Popover content={<AddFriendCard oa={oa} />} trigger="click" placement="bottomRight">
          <Tooltip title="QR เพิ่มเพื่อน">
            <Button type="text" icon={<QrcodeOutlined />} aria-label="QR เพิ่มเพื่อน" />
          </Tooltip>
        </Popover>
      )}
      {user && (
        <Dropdown
          trigger={["click"]}
          placement="bottomRight"
          menu={{
            items: [
              { key: "who", type: "group", label: `เข้าสู่ระบบเป็น ${user}` },
              { type: "divider" },
              { key: "signout", icon: <LogoutOutlined />, label: "ออกจากระบบ", danger: true },
            ],
            onClick: ({ key }) => {
              if (key === "signout") void signOut();
            },
          }}
        >
          <Button type="text" icon={<UserOutlined />} aria-label={`บัญชี ${user}`} />
        </Dropdown>
      )}
    </header>
  );
}
