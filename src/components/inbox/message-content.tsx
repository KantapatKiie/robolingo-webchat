"use client";

import { EnvironmentOutlined, FileOutlined } from "@ant-design/icons";
import { Image } from "antd";
import type { ChatMessage, MediaSource, MessageContent as Content } from "@/domain/chat";
import { endpoints } from "@/lib/client/api";
import { describeContent, formatDuration, formatFileSize } from "@/lib/client/format";
import styles from "./inbox.module.css";

function mediaUrl(messageId: string, source: MediaSource) {
  return source.provider === "external" ? source.url : endpoints.content(messageId);
}

function stickerUrl(stickerId: string, animated: boolean) {
  return animated
    ? `https://stickershop.line-scdn.net/stickershop/v1/sticker/${stickerId}/iPhone/sticker_animation@2x.png`
    : `https://stickershop.line-scdn.net/stickershop/v1/sticker/${stickerId}/android/sticker.png`;
}

export function isBareContent(content: Content) {
  return content.type === "sticker" || content.type === "image" || content.type === "video";
}

export function MessageContent({ message }: { message: ChatMessage }) {
  const { content } = message;

  switch (content.type) {
    case "text":
      return <p className={styles.text}>{content.text}</p>;
    case "sticker":
      return (
        <Image
          className={styles.sticker}
          src={stickerUrl(content.stickerId, content.animated)}
          alt={content.keywords?.join(", ") || "สติกเกอร์"}
          width={120}
          height={120}
          preview={false}
          fallback={stickerUrl(content.stickerId, false)}
        />
      );
    case "image":
      return (
        <Image
          className={styles.photo}
          src={mediaUrl(message.id, content.source)}
          alt="รูปภาพจากลูกค้า"
          width={220}
          rootClassName={styles.photoRoot}
        />
      );
    case "video":
      return (
        <video className={styles.video} src={mediaUrl(message.id, content.source)} controls preload="metadata" />
      );
    case "audio":
      return (
        <div className={styles.audio}>
          <audio src={mediaUrl(message.id, content.source)} controls preload="none" />
          {formatDuration(content.durationMs) && (
            <span className={styles.subtle}>{formatDuration(content.durationMs)}</span>
          )}
        </div>
      );
    case "file":
      return (
        <a className={styles.attachment} href={endpoints.content(message.id)} download={content.fileName}>
          <FileOutlined aria-hidden />
          <span>
            <strong>{content.fileName}</strong>
            <span className={styles.subtle}>{formatFileSize(content.fileSize)}</span>
          </span>
        </a>
      );
    case "location":
      return (
        <a
          className={styles.attachment}
          href={`https://www.google.com/maps?q=${content.latitude},${content.longitude}`}
          target="_blank"
          rel="noreferrer"
        >
          <EnvironmentOutlined aria-hidden />
          <span>
            <strong>{content.title ?? "ตำแหน่งที่ตั้ง"}</strong>
            {content.address && <span className={styles.subtle}>{content.address}</span>}
          </span>
        </a>
      );
    case "unsent":
      return <p className={styles.unsent}>ลูกค้ายกเลิกการส่งข้อความนี้</p>;
    default:
      return <p className={styles.unsent}>{describeContent(content)}</p>;
  }
}
