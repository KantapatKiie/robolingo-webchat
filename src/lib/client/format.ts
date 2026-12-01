import type { ChatMessage, MessageContent } from "@/domain/chat";

const TIME_ZONE = "Asia/Bangkok";
const DAY_MS = 24 * 60 * 60 * 1000;

const clock = new Intl.DateTimeFormat("th-TH", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: TIME_ZONE,
});
const calendarDay = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });
const weekdayDate = new Intl.DateTimeFormat("th-TH", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: TIME_ZONE,
});
const weekdayDateYear = new Intl.DateTimeFormat("th-TH", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});
const shortDate = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", timeZone: TIME_ZONE });
const shortWeekday = new Intl.DateTimeFormat("th-TH", { weekday: "short", timeZone: TIME_ZONE });
const fullDate = new Intl.DateTimeFormat("th-TH", { dateStyle: "long", timeStyle: "short", timeZone: TIME_ZONE });
const languages = new Intl.DisplayNames(["th"], { type: "language" });

export const dayKey = (timestamp: number) => calendarDay.format(timestamp);

function daysBetween(from: number, to: number) {
  return Math.round((Date.parse(dayKey(to)) - Date.parse(dayKey(from))) / DAY_MS);
}

export const formatClock = (timestamp: number) => clock.format(timestamp);

export const formatFullDate = (timestamp: number) => fullDate.format(timestamp);

export function formatDayLabel(timestamp: number, now = Date.now()) {
  const diff = daysBetween(timestamp, now);
  if (diff === 0) return "วันนี้";
  if (diff === 1) return "เมื่อวาน";
  return dayKey(timestamp).slice(0, 4) === dayKey(now).slice(0, 4)
    ? weekdayDate.format(timestamp)
    : weekdayDateYear.format(timestamp);
}

export function formatListTime(timestamp: number, now = Date.now()) {
  const diff = daysBetween(timestamp, now);
  if (diff === 0) return clock.format(timestamp);
  if (diff === 1) return "เมื่อวาน";
  if (diff < 7) return shortWeekday.format(timestamp);
  return shortDate.format(timestamp);
}

export function formatLanguage(code?: string) {
  if (!code) return undefined;
  try {
    return languages.of(code) ?? code;
  } catch {
    return code;
  }
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDuration(ms?: number) {
  if (!ms) return undefined;
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function describeContent(content: MessageContent): string {
  switch (content.type) {
    case "text":
      return content.text;
    case "sticker":
      return "ส่งสติกเกอร์";
    case "image":
      return "ส่งรูปภาพ";
    case "video":
      return "ส่งวิดีโอ";
    case "audio":
      return "ส่งข้อความเสียง";
    case "file":
      return `ส่งไฟล์ ${content.fileName}`;
    case "location":
      return content.title ? `ส่งตำแหน่ง ${content.title}` : "ส่งตำแหน่งที่ตั้ง";
    case "follow":
      return content.unblocked ? "เลิกบล็อกและเพิ่มเพื่อนอีกครั้ง" : "เพิ่มเพื่อนแล้ว";
    case "unfollow":
      return "บล็อกบัญชีนี้";
    case "unsent":
      return "ยกเลิกการส่งข้อความ";
    case "unsupported":
      return "ส่งข้อความที่แสดงที่นี่ไม่ได้";
  }
}

export function previewOf(message: ChatMessage | null) {
  if (!message) return "";
  const text = describeContent(message.content);
  return message.direction === "outbound" ? `คุณ: ${text}` : text;
}
