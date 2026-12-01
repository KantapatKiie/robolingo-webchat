import styles from "./setup-notice.module.css";

export function SetupNotice({ missing, webhookUrl }: { missing: string[]; webhookUrl: string }) {
  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <h1>ยังเชื่อมต่อ LINE OA ไม่ครบ</h1>
        <p>เพิ่มค่าต่อไปนี้ใน Environment Variables ของโปรเจกต์ แล้ว deploy ใหม่อีกครั้ง</p>
        <ul className={styles.vars}>
          {missing.map((name) => (
            <li key={name}>
              <code>{name}</code>
            </li>
          ))}
        </ul>
        <p>จากนั้นตั้งค่า Webhook URL ใน LINE Developers Console เป็น</p>
        <p className={styles.url}>
          <code>{webhookUrl}</code>
        </p>
        <p className={styles.hint}>อย่าลืมเปิด &ldquo;Use webhook&rdquo; และปิดข้อความตอบกลับอัตโนมัติใน LINE Official Account Manager</p>
      </div>
    </main>
  );
}
