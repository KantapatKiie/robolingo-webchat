import { z } from "zod";
import { TEXT_LIMIT } from "@/domain/chat";
import { isSendableSticker } from "@/domain/stickers";
import { AppError } from "@/lib/errors";

export const lineUserId = z.string().regex(/^U[0-9a-f]{32}$/, "LINE user ID ไม่ถูกต้อง");

export const lineMessageId = z.string().regex(/^\d{1,32}$/, "รหัสข้อความ LINE ไม่ถูกต้อง");

export const sendMessageInput = z.object({
  id: z.uuid("รหัสอ้างอิงข้อความไม่ถูกต้อง"),
  content: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("text"),
      text: z
        .string()
        .transform((value) => value.trim())
        .pipe(z.string().min(1, "พิมพ์ข้อความก่อนส่ง").max(TEXT_LIMIT, `ข้อความยาวเกิน ${TEXT_LIMIT} ตัวอักษร`)),
    }),
    z
      .object({ type: z.literal("sticker"), packageId: z.string(), stickerId: z.string() })
      .refine((sticker) => isSendableSticker(sticker.packageId, sticker.stickerId), "สติกเกอร์นี้ส่งผ่าน LINE Messaging API ไม่ได้"),
  ]),
});

export function parseOrThrow<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(400, "invalid_request", result.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง");
  }
  return result.data;
}
