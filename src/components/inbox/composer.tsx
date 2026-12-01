"use client";

import { SendOutlined } from "@ant-design/icons";
import { Button, Input, Tooltip } from "antd";
import { useRef, type KeyboardEvent } from "react";
import { TEXT_LIMIT, type PublicContact } from "@/domain/chat";
import styles from "./inbox.module.css";

interface ComposerProps {
  contact: PublicContact;
  value: string;
  onChange: (value: string) => void;
  onSend: (text: string) => void;
}

export function Composer({ contact, value, onChange, onSend }: ComposerProps) {
  const composing = useRef(false);
  const text = value.trim();
  const overLimit = text.length > TEXT_LIMIT;

  if (!contact.following) {
    return (
      <div className={styles.composerBlocked} role="status">
        {contact.displayName} บล็อกบัญชีนี้อยู่ ข้อความใหม่จะส่งไม่ถึงจนกว่าจะเพิ่มเพื่อนอีกครั้ง
      </div>
    );
  }

  const submit = () => {
    if (!text || overLimit) return;
    onSend(text);
    onChange("");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || composing.current || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  };

  return (
    <form
      className={styles.composer}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Input.TextArea
        className={styles.composerInput}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onCompositionStart={() => (composing.current = true)}
        onCompositionEnd={() => (composing.current = false)}
        placeholder={`ตอบ ${contact.displayName}`}
        aria-label={`ข้อความถึง ${contact.displayName}`}
        autoSize={{ minRows: 1, maxRows: 6 }}
        status={overLimit ? "error" : undefined}
        count={{ show: text.length > TEXT_LIMIT - 500, max: TEXT_LIMIT }}
        variant="filled"
        autoFocus
      />
      <Tooltip title="Enter เพื่อส่ง, Shift + Enter เพื่อขึ้นบรรทัดใหม่" placement="topRight">
        <Button
          htmlType="submit"
          type="primary"
          icon={<SendOutlined />}
          disabled={!text || overLimit}
          aria-label="ส่งข้อความ"
        />
      </Tooltip>
    </form>
  );
}
