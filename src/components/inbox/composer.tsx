"use client";

import { SendOutlined } from "@ant-design/icons";
import { Button, Input, Tooltip } from "antd";
import type { TextAreaRef } from "antd/es/input/TextArea";
import { useRef, type KeyboardEvent } from "react";
import { TEXT_LIMIT, type OutgoingContent, type PublicContact } from "@/domain/chat";
import { ExpressionPicker } from "./expression-picker";
import styles from "./inbox.module.css";

interface ComposerProps {
  contact: PublicContact;
  value: string;
  onChange: (value: string) => void;
  onSend: (content: OutgoingContent) => void;
}

export function Composer({ contact, value, onChange, onSend }: ComposerProps) {
  const composing = useRef(false);
  const input = useRef<TextAreaRef>(null);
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
    onSend({ type: "text", text });
    onChange("");
  };

  const insertEmoji = (emoji: string) => {
    const field = input.current?.resizableTextArea?.textArea;
    const start = field?.selectionStart ?? value.length;
    const end = field?.selectionEnd ?? value.length;
    onChange(`${value.slice(0, start)}${emoji}${value.slice(end)}`);
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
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
      <ExpressionPicker onEmoji={insertEmoji} onSticker={(sticker) => onSend({ type: "sticker", ...sticker })} />
      <Input.TextArea
        ref={input}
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
