# Robolingo Webchat

เว็บแชทสำหรับตอบลูกค้าที่ทักเข้ามาทาง LINE Official Account เห็นว่าใครเป็นคนส่ง เลือกแชทแล้วตอบกลับจากหน้าเว็บได้ทันที

| | |
| --- | --- |
| LINE OA สำหรับทดสอบ | [@035oyllk](https://line.me/R/ti/p/@035oyllk) |
| เว็บแชท | <https://robolingo-webchat-one.vercel.app> |
| บัญชีทดสอบ | ชื่อผู้ใช้ `admin` รหัสผ่าน `P@ssw0rd123` หรือกดปุ่ม "เข้าสู่ระบบด้วยบัญชีทดสอบ" ที่หน้า login |
| Repository | <https://github.com/KantapatKiie/robolingo-webchat> |

### ลองใช้งานใน 3 ขั้นตอน

1. เพิ่มเพื่อน LINE OA ด้วยลิงก์ด้านบน หรือสแกน QR ในหน้าเว็บแชท
2. ส่งข้อความจากแอป LINE แชทจะขึ้นในเว็บภายในไม่กี่วินาที พร้อมชื่อและรูปโปรไฟล์
3. เลือกแชทแล้วตอบกลับเป็นข้อความ อีโมจิ หรือสติกเกอร์ ข้อความจะไปถึงแอป LINE ทันที

## สิ่งที่ทำได้

- รับข้อความจาก LINE ผ่าน webhook ทั้งข้อความ สติกเกอร์ รูป วิดีโอ เสียง ไฟล์ และตำแหน่ง
- แสดงรายชื่อลูกค้าพร้อมชื่อ รูปโปรไฟล์ สถานะ ภาษา และ LINE user ID จาก Profile API
- เลือกลูกค้าแล้วตอบกลับด้วย Push API ข้อความขึ้นทันทีแบบ optimistic ถ้าส่งไม่สำเร็จจะกดส่งซ้ำหรือลบได้
- แทรกอีโมจิในข้อความ และส่งสติกเกอร์ LINE จากชุดที่ Messaging API อนุญาตให้ bot ส่ง
- เปิดเสียงแจ้งเตือนและ browser notification เมื่อมีข้อความใหม่ กดที่ notification เพื่อเปิดแชทนั้นได้ทันที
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
| Auth | หน้า login พร้อม session cookie ที่เซ็นด้วย HMAC ตรวจที่ `proxy.ts` |
| Storage | Upstash Redis บน Vercel ส่วนตอน dev ใช้ in-memory store อัตโนมัติถ้าไม่มี Redis |
| Realtime | SWR polling ทุก 2–3 วินาที และหยุดเมื่อแท็บไม่ได้เปิดอยู่ |

### การตัดสินใจที่สำคัญ

- **Idempotency ทั้งขาเข้าและขาออก**: event จาก LINE ถูก claim ด้วย `webhookEventId` (`SET NX`) จึงไม่บันทึกซ้ำเมื่อ LINE redeliver ถ้าประมวลผลล้มเหลวจะปล่อย claim คืนเพื่อให้ redeliver ได้ ส่วนข้อความขาออกใช้ UUID ที่ client สร้างเป็น `X-Line-Retry-Key` การกดส่งซ้ำจึงไม่ทำให้ลูกค้าได้ข้อความเบิ้ล
- **โครงสร้างข้อมูลใน Redis**: แต่ละข้อความเก็บแยก key และเรียงลำดับด้วย sorted set ต่อห้อง จึงแก้ไขข้อความเดียวได้ (เช่นตอนลูกค้ายกเลิกส่ง) ปิด `automaticDeserialization` ไว้เพราะ message ID ของ LINE ยาวเกิน `Number.MAX_SAFE_INTEGER`
- **Media**: รูป วิดีโอ และไฟล์ที่อยู่บน LINE ต้องใช้ access token ในการดึง จึงผ่าน `/api/line/content/:id` ฝั่ง server เพื่อไม่ให้ token หลุดไปที่ browser
- **Read receipt**: เมื่อเปิดอ่านแชท ระบบเรียก `markMessagesAsReadByToken` ให้ฝั่งลูกค้าเห็นว่าอ่านแล้ว (มีผลเมื่อบัญชีตั้งค่า mark-as-read แบบ manual)
- **ป้องกันหน้าเว็บ**: ถ้าตั้ง `WEBCHAT_PASSWORD` หน้าเว็บและ API ต้องเข้าสู่ระบบก่อน session เป็น cookie แบบ httpOnly ที่เซ็นด้วย HMAC-SHA256 และตรวจใน `proxy.ts` ยกเว้น webhook ที่ตรวจด้วย signature ของ LINE อยู่แล้ว ถ้าตั้ง `WEBCHAT_DEMO_LOGIN=true` หน้า login จะแสดงบัญชีทดสอบพร้อมปุ่มเข้าสู่ระบบให้ผู้ทดสอบ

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
| `WEBCHAT_USERNAME`, `WEBCHAT_PASSWORD` | ไม่ | บัญชีสำหรับเข้าหน้าเว็บ ถ้าไม่ตั้งรหัสผ่านจะไม่มีหน้า login |
| `WEBCHAT_DEMO_LOGIN` | ไม่ | `true` เพื่อแสดงบัญชีทดสอบและปุ่มเข้าสู่ระบบด่วนที่หน้า login |
| `WEBCHAT_ALLOW_SIGNUP` | ไม่ | `true` เพื่อเปิดหน้าสมัครใช้งาน บัญชีเก็บใน Redis และ hash รหัสผ่านด้วย scrypt |
| `WEBCHAT_SESSION_SECRET` | ไม่ | คีย์สำหรับเซ็น session ถ้าไม่ตั้งจะสร้างจาก channel secret และรหัสผ่าน |

ถ้าต้องการให้ LINE ส่ง webhook มาที่เครื่องตัวเอง ใช้ tunnel เช่น `cloudflared tunnel --url http://localhost:3000` แล้วตั้ง Webhook URL เป็น `https://<tunnel>/api/line/webhook`

## Deploy บน Vercel

1. Import repository นี้ใน Vercel
2. ใส่ `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN` และตัวแปร `WEBCHAT_*` ใน Environment Variables
3. Storage → Create → Upstash for Redis → Connect กับโปรเจกต์ แล้ว redeploy
4. LINE Developers Console → Messaging API → ตั้ง Webhook URL เป็น `https://<domain>/api/line/webhook` กด Verify และเปิด Use webhook
5. LINE Official Account Manager → การตั้งค่าการตอบกลับ → ปิดข้อความตอบกลับอัตโนมัติ

## ข้อจำกัดและสิ่งที่จะทำต่อ

| เรื่อง | สถานะตอนนี้ | เหตุผลและแนวทาง |
| --- | --- | --- |
| Realtime | SWR polling ทุก 2–3 วินาที | Vercel Functions ไม่รองรับ WebSocket ค้างนาน polling จึงเรียบง่ายและทนทานที่สุดสำหรับขนาดงานนี้ ถ้าต้องการ latency ต่ำกว่านี้จะเปลี่ยนเป็น Pusher หรือ Ably โดย webhook publish event หลังบันทึกข้อความ |
| ส่งรูป วิดีโอ เสียง | ยังไม่รองรับ | LINE ต้องการ URL สาธารณะแบบ HTTPS ของไฟล์ แนวทางคืออัปโหลดเข้า Vercel Blob แล้วส่ง URL ไปกับ Push API ส่วนไฟล์ทั่วไปอย่าง PDF นั้น Messaging API ไม่อนุญาตให้ bot ส่งเลย |
| ประวัติแชท | โหลด 200 ข้อความล่าสุดต่อห้อง | โครงสร้าง sorted set รองรับการแบ่งหน้าด้วย `ZRANGE` อยู่แล้ว เหลือเพิ่ม cursor และ infinite scroll |
| สิทธิ์ผู้ใช้ | ทุกบัญชีเห็นทุกแชท | ถ้ามีหลายทีมจะเพิ่ม role และการมอบหมายแชทให้ผู้ดูแลแต่ละคน |
| โควตา LINE | แพ็กฟรี 300 ข้อความต่อเดือน | ถ้าโควตาหมด UI จะแจ้ง error ที่ชัดเจน และใช้ Reply API แทน Push ได้เมื่อ reply token ยังไม่หมดอายุ |

## การทดสอบ

| ชุด | คำสั่ง | ครอบคลุม |
| --- | --- | --- |
| CI | GitHub Actions | รัน lint, typecheck, unit test และ build ทุก push และ pull request |
| Unit และ route | `pnpm test` | webhook signature, กัน event ซ้ำ, unsend, retry key, quota error, ส่งสติกเกอร์, validation, session token, scrypt, สมัครและเข้าสู่ระบบ, การจัดกลุ่ม bubble และ contract ของ store |
| Store contract กับ Redis จริง | `KV_REST_API_URL=… KV_REST_API_TOKEN=… pnpm test` | ชุดเดียวกับ memory store รันบน Upstash โดยใช้ namespace สุ่มและลบทิ้งหลังจบ |
| Smoke | `BASE_URL=https://… WEBCHAT_PASSWORD=… LINE_CHANNEL_SECRET=… pnpm test:smoke` | health, webhook signature, redirect ไปหน้า login, cookie แบบ HttpOnly, หน้า inbox และ API |
| Load | `BASE_URL=https://… WEBCHAT_PASSWORD=… LINE_CHANNEL_SECRET=… pnpm test:load` | autocannon ยิง `/api/conversations`, `/api/health` และ webhook ที่เซ็นแล้ว เกณฑ์ผ่านคือ p99 ไม่เกิน 1500ms และ error ไม่เกิน 1% ปรับได้ด้วย `LOAD_CONNECTIONS`, `LOAD_DURATION`, `LOAD_MAX_P99_MS` |

ผล load test บน production build ในเครื่อง (10 connections, 10 วินาทีต่อชุด, Redis จริง)

| Endpoint | req/s | p50 | p99 | error |
| --- | --- | --- | --- | --- |
| `GET /api/conversations` | 38 | 253ms | 368ms | 0 |
| `GET /api/health` | 38 | 253ms | 346ms | 0 |
| `POST /api/line/webhook` | 4,977 | 1ms | 5ms | 0 |

latency ของสอง endpoint แรกมาจากระยะทางไป Upstash เกือบทั้งหมด จึงไม่ได้ pin region ของ Vercel function ไว้ที่สิงคโปร์ และปล่อยให้อยู่ใกล้ฐานข้อมูลแทน

`GET /api/health` ใช้ตรวจสถานะระบบได้โดยไม่ต้องเข้าสู่ระบบ

## คำสั่งที่ใช้บ่อย

| คำสั่ง | ใช้ทำอะไร |
| --- | --- |
| `pnpm dev` | dev server |
| `pnpm test` | unit และ route tests (Vitest) |
| `pnpm test:smoke` | smoke test กับ URL ที่ระบุใน `BASE_URL` |
| `pnpm test:load` | load test กับ URL ที่ระบุใน `BASE_URL` |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript |
| `pnpm build` | production build |
