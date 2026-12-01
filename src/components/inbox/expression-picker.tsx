"use client";

import { SmileOutlined } from "@ant-design/icons";
import { Button, Popover, Tabs, Tooltip } from "antd";
import { useState } from "react";
import { SENDABLE_STICKERS, stickerImageUrl } from "@/domain/stickers";
import styles from "./expression-picker.module.css";

const EMOJI = [
  "😀", "😁", "😂", "🤣", "😊", "🙂", "😉", "😍",
  "😘", "😎", "🤔", "😅", "😮", "😢", "😭", "😴",
  "🥳", "🙏", "👍", "👎", "👌", "👏", "🙌", "👋",
  "💪", "🤝", "❤️", "💚", "💙", "🔥", "✨", "🎉",
  "⭐", "✅", "❌", "⏰", "📅", "📍", "📞", "💬",
  "📚", "✏️", "🎓", "🤖", "🎁", "💡", "🚗", "☕",
];

interface ExpressionPickerProps {
  onEmoji: (emoji: string) => void;
  onSticker: (sticker: { packageId: string; stickerId: string }) => void;
}

export function ExpressionPicker({ onEmoji, onSticker }: ExpressionPickerProps) {
  const [open, setOpen] = useState(false);

  const content = (
    <Tabs
      className={styles.tabs}
      size="small"
      items={[
        {
          key: "emoji",
          label: <span className={styles.tabEmoji}>😀</span>,
          children: (
            <div className={styles.emojiGrid} role="listbox" aria-label="อีโมจิ">
              {EMOJI.map((emoji) => (
                <button key={emoji} type="button" className={styles.emoji} onClick={() => onEmoji(emoji)} aria-label={emoji}>
                  {emoji}
                </button>
              ))}
            </div>
          ),
        },
        ...SENDABLE_STICKERS.map((pack) => ({
          key: pack.packageId,
          label: (
            <span
              className={styles.tabSticker}
              style={{ backgroundImage: `url(${stickerImageUrl(pack.stickerIds[0])})` }}
              aria-label={`สติกเกอร์ชุด ${pack.packageId}`}
            />
          ),
          children: (
            <div className={styles.stickerGrid} role="listbox" aria-label="สติกเกอร์">
              {pack.stickerIds.map((stickerId) => (
                <button
                  key={stickerId}
                  type="button"
                  className={styles.sticker}
                  onClick={() => {
                    onSticker({ packageId: pack.packageId, stickerId });
                    setOpen(false);
                  }}
                  aria-label={`ส่งสติกเกอร์ ${stickerId}`}
                >
                  <span style={{ backgroundImage: `url(${stickerImageUrl(stickerId)})` }} />
                </button>
              ))}
            </div>
          ),
        })),
      ]}
    />
  );

  return (
    <Popover
      content={content}
      trigger="click"
      placement="topLeft"
      open={open}
      onOpenChange={setOpen}
      destroyOnHidden
      styles={{ container: { padding: "4px 8px 8px" } }}
    >
      <Tooltip title="อีโมจิและสติกเกอร์" open={open ? false : undefined}>
        <Button type="text" icon={<SmileOutlined />} aria-label="อีโมจิและสติกเกอร์" />
      </Tooltip>
    </Popover>
  );
}
