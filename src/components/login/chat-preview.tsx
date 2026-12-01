import styles from "./chat-preview.module.css";

const MESSAGES = [
  { side: "in", text: "สวัสดีค่ะ ลูกอายุ 8 ขวบ มีคอร์สภาษาอังกฤษวันเสาร์ไหมคะ", time: "10:02" },
  { side: "out", text: "มีครับ รอบเสาร์ 10:00 และ 13:00 เดี๋ยวส่งตารางเรียนให้นะครับ", time: "10:03" },
  { side: "in", text: "สนใจรอบ 10 โมงค่ะ", time: "10:04" },
  { side: "out", text: "รับทราบครับ ส่งรายละเอียดการสมัครให้ทางแชทนี้เลยนะครับ", time: "10:04" },
] as const;

export function ChatPreview() {
  return (
    <figure className={styles.figure} aria-hidden>
      <div className={styles.window}>
        <div className={styles.header}>
          <span className={styles.avatar}>ม</span>
          <span>
            <strong>คุณแม่น้องมายด์</strong>
            <small>เป็นเพื่อนกับบัญชีนี้</small>
          </span>
        </div>
        <ol className={styles.thread}>
          <li className={styles.day}>
            <span>วันนี้</span>
          </li>
          {MESSAGES.map((message, index) => (
            <li
              key={index}
              className={styles.row}
              data-side={message.side}
              style={{ animationDelay: `${200 + index * 450}ms` }}
            >
              <span className={styles.bubble}>{message.text}</span>
              <time>{message.time}</time>
            </li>
          ))}
        </ol>
      </div>
      <figcaption className={styles.caption}>
        ลูกค้าคุยผ่าน LINE ตามปกติ ทีมงานเห็นทุกแชทและตอบกลับได้จากหน้าเว็บเดียว
      </figcaption>
    </figure>
  );
}
