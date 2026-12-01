import { z } from "zod";
import { TEXT_LIMIT } from "@/domain/chat";
import { AppError } from "@/lib/errors";

export const lineUserId = z.string().regex(/^U[0-9a-f]{32}$/, "LINE user ID ไม่ถูกต้อง");

export const lineMessageId = z.string().regex(/^\d{1,32}$/, "รหัสข้อความ LINE ไม่ถูกต้อง");

export const sendMessageInput = z.object({
  id: z.uuid("รหัสอ้างอิงข้อความไม่ถูกต้อง"),
  text: z
    .string()
    .transform((value) => value.trim())
    .pipe(z.string().min(1, "พิมพ์ข้อความก่อนส่ง").max(TEXT_LIMIT, `ข้อความยาวเกิน ${TEXT_LIMIT} ตัวอักษร`)),
});

export function parseOrThrow<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(400, "invalid_request", result.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง");
  }
  return result.data;
}
