# Robolingo Webchat

เว็บแชทสำหรับตอบลูกค้าที่ทักเข้ามาทาง LINE Official Account เห็นว่าใครเป็นคนส่ง เลือกแชทแล้วตอบกลับจากหน้าเว็บได้ทันที

- LINE OA สำหรับทดสอบ: [@035oyllk](https://line.me/R/ti/p/@035oyllk)
- เว็บแชท: <https://robolingo-webchat.vercel.app>
- Repository: <https://github.com/KantapatKiie/robolingo-webchat>

## สิ่งที่ทำได้

- รับข้อความจาก LINE ผ่าน webhook ทั้งข้อความ สติกเกอร์ รูป วิดีโอ เสียง ไฟล์ และตำแหน่ง
- แสดงรายชื่อลูกค้าพร้อมชื่อ รูปโปรไฟล์ สถานะ ภาษา และ LINE user ID จาก Profile API
- เลือกลูกค้าแล้วตอบกลับด้วย Push API ข้อความขึ้นทันทีแบบ optimistic ถ้าส่งไม่สำเร็จจะกดส่งซ้ำหรือลบได้
- นับข้อความที่ยังไม่อ่าน ค้นหาชื่อ กรองเฉพาะแชทที่ยังไม่อ่าน และแสดงจำนวนที่ยังไม่อ่านบน title ของแท็บ
- ติดตามการเพิ่มเพื่อน บล็อก และการยกเลิกส่งข้อความ (unsend) ของลูกค้า
- ใช้งานได้ทั้งจอใหญ่ (3 คอลัมน์) และมือถือ

## สถาปัตยกรรม

```text
LINE Platform ──webhook──▶ /api/line/webhook ──▶ inbox service ──▶ Upstash Redis
                                                     ▲
Browser (SWR polling) ──▶ /api/conversations ────────┘
                     └──▶ /api/conversations/:userId/messages ──push──▶ LINE Messaging API
```

| ส่วน | รายละเอียด |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components, Turbopack), React 19, TypeScript strict |
| UI | Ant Design 6 พร้อม theme ของโปรเจกต์ และ CSS Modules สำหรับหน้าแชท |
| LINE | `@line/bot-sdk` ตรวจ `x-line-signature` ทุก request ก่อนประมวลผล |
| Storage | Upstash Redis บน Vercel ส่วนตอน dev ใช้ in-memory store อัตโนมัติถ้าไม่มี Redis |
| Realtime | SWR polling ทุก 2–3 วินาที และหยุดเมื่อแท็บไม่ได้เปิดอยู่ |

### การตัดสินใจที่สำคัญ

- **Idempotency ทั้งขาเข้าและขาออก**: event จาก LINE ถูก claim ด้วย `webhookEventId` (`SET NX`) จึงไม่บันทึกซ้ำเมื่อ LINE redeliver ถ้าประมวลผลล้มเหลวจะปล่อย claim คืนเพื่อให้ redeliver ได้ ส่วนข้อความขาออกใช้ UUID ที่ client สร้างเป็น `X-Line-Retry-Key` การกดส่งซ้ำจึงไม่ทำให้ลูกค้าได้ข้อความเบิ้ล
- **โครงสร้างข้อมูลใน Redis**: แต่ละข้อความเก็บแยก key และเรียงลำดับด้วย sorted set ต่อห้อง จึงแก้ไขข้อความเดียวได้ (เช่นตอนลูกค้ายกเลิกส่ง) ปิด `automaticDeserialization` ไว้เพราะ message ID ของ LINE ยาวเกิน `Number.MAX_SAFE_INTEGER`
- **Media**: รูป วิดีโอ และไฟล์ที่อยู่บน LINE ต้องใช้ access token ในการดึง จึงผ่าน `/api/line/content/:id` ฝั่ง server เพื่อไม่ให้ token หลุดไปที่ browser
- **Read receipt**: เมื่อเปิดอ่านแชท ระบบเรียก `markMessagesAsReadByToken` ให้ฝั่งลูกค้าเห็นว่าอ่านแล้ว (มีผลเมื่อบัญชีตั้งค่า mark-as-read แบบ manual)
- **ป้องกันหน้าเว็บ**: ถ้าตั้ง `WEBCHAT_PASSWORD` หน้าเว็บและ API จะต้องใส่ Basic Auth ยกเว้น webhook ที่ตรวจด้วย signature อยู่แล้ว

## เริ่มใช้งานในเครื่อง

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

| ตัวแปร | จำเป็น | ที่มา |
| --- | --- | --- |
| `LINE_CHANNEL_SECRET` | ใช่ | LINE Developers Console → Basic settings |
| `LINE_CHANNEL_ACCESS_TOKEN` | ใช่ | LINE Developers Console → Messaging API → Channel access token (long-lived) |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | ใช่บน Vercel | Vercel → Storage → Upstash for Redis (ใส่ให้อัตโนมัติเมื่อ connect) |
| `WEBCHAT_USERNAME`, `WEBCHAT_PASSWORD` | ไม่ | ใส่เมื่อต้องการล็อกหน้าเว็บด้วย Basic Auth |

ถ้าต้องการให้ LINE ส่ง webhook มาที่เครื่องตัวเอง ใช้ tunnel เช่น `cloudflared tunnel --url http://localhost:3000` แล้วตั้ง Webhook URL เป็น `https://<tunnel>/api/line/webhook`

## Deploy บน Vercel

1. Import repository นี้ใน Vercel
2. ใส่ `LINE_CHANNEL_SECRET` และ `LINE_CHANNEL_ACCESS_TOKEN` ใน Environment Variables
3. Storage → Create → Upstash for Redis → Connect กับโปรเจกต์ แล้ว redeploy
4. LINE Developers Console → Messaging API → ตั้ง Webhook URL เป็น `https://<domain>/api/line/webhook` กด Verify และเปิด Use webhook
5. LINE Official Account Manager → การตั้งค่าการตอบกลับ → ปิดข้อความตอบกลับอัตโนมัติ

## คำสั่งที่ใช้บ่อย

| คำสั่ง | ใช้ทำอะไร |
| --- | --- |
| `pnpm dev` | dev server |
| `pnpm test` | unit และ route tests (Vitest) |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript |
| `pnpm build` | production build |
