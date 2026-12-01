import { HTTPFetchError } from "@line/bot-sdk";
import { ConfigError } from "@/lib/env";

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

function lineErrorDetail(error: HTTPFetchError) {
  try {
    const body = JSON.parse(error.body) as { message?: string };
    return body.message ?? error.statusText;
  } catch {
    return error.statusText;
  }
}

export function fromLineError(error: unknown): AppError {
  if (!(error instanceof HTTPFetchError)) {
    return new AppError(502, "line_unreachable", "เชื่อมต่อ LINE ไม่ได้ ลองส่งใหม่อีกครั้ง");
  }
  const detail = lineErrorDetail(error);
  switch (error.status) {
    case 400:
      return new AppError(422, "line_rejected", `LINE ไม่รับข้อความนี้: ${detail}`);
    case 401:
      return new AppError(502, "line_unauthorized", "Channel access token ไม่ถูกต้องหรือหมดอายุ");
    case 403:
      return new AppError(502, "line_forbidden", "บัญชีนี้ไม่มีสิทธิ์ใช้ API ที่เรียก");
    case 429:
      return new AppError(429, "line_quota", "ส่งข้อความเกินโควตาของเดือนนี้ หรือส่งถี่เกินไป");
    default:
      return new AppError(502, "line_error", `LINE ตอบกลับด้วยข้อผิดพลาด ${error.status}: ${detail}`);
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status });
  }
  if (error instanceof ConfigError) {
    return Response.json(
      { error: { code: "not_configured", message: `ยังไม่ได้ตั้งค่า ${error.missing.join(", ")}` } },
      { status: 503 },
    );
  }
  console.error(error);
  return Response.json({ error: { code: "internal", message: "เกิดข้อผิดพลาดที่เซิร์ฟเวอร์" } }, { status: 500 });
}
