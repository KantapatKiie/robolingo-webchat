"use client";

import { LockOutlined, UserOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Input } from "antd";
import { useState } from "react";
import { api, ApiError } from "@/lib/client/api";
import styles from "./login.module.css";

interface Credentials {
  username: string;
  password: string;
}

interface LoginFormProps {
  next: string;
  demo: Credentials | null;
}

export function LoginForm({ next, demo }: LoginFormProps) {
  const [form] = Form.useForm<Credentials>();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async (values: Credentials) => {
    setSubmitting(true);
    setError(null);
    try {
      await api.login(values);
      window.location.assign(next);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "เข้าสู่ระบบไม่สำเร็จ");
      setSubmitting(false);
    }
  };

  const useDemo = () => {
    if (!demo) return;
    form.setFieldsValue(demo);
    void signIn(demo);
  };

  return (
    <main className={styles.page}>
      <div className={styles.column}>
        <div className={styles.brand}>
          <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden>
            <rect width="32" height="32" rx="7" fill="#0B7A4B" />
            <path
              d="M8 10.5c0-1.4 1.1-2.5 2.5-2.5h11c1.4 0 2.5 1.1 2.5 2.5v8c0 1.4-1.1 2.5-2.5 2.5H15l-4.6 3.4c-.4.3-.9 0-.9-.4V21h-1c-.3 0-.5-.2-.5-.5Z"
              fill="#fff"
            />
          </svg>
          <span>Robolingo Webchat</span>
        </div>

        <h1 className={styles.title}>เข้าสู่ระบบ</h1>
        <p className={styles.lead}>ตอบแชทลูกค้าที่ทักเข้ามาทาง LINE Official Account</p>

        {error && <Alert className={styles.alert} type="error" title={error} showIcon />}

        <Form<Credentials> form={form} layout="vertical" requiredMark={false} onFinish={signIn} disabled={submitting}>
          <Form.Item label="ชื่อผู้ใช้" name="username" rules={[{ required: true, message: "กรอกชื่อผู้ใช้" }]}>
            <Input prefix={<UserOutlined aria-hidden />} autoComplete="username" autoFocus size="large" />
          </Form.Item>
          <Form.Item label="รหัสผ่าน" name="password" rules={[{ required: true, message: "กรอกรหัสผ่าน" }]}>
            <Input.Password prefix={<LockOutlined aria-hidden />} autoComplete="current-password" size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
            เข้าสู่ระบบ
          </Button>
        </Form>

        {demo && (
          <section className={styles.demo} aria-labelledby="demo-title">
            <h2 id="demo-title">บัญชีสำหรับผู้ทดสอบ</h2>
            <dl>
              <dt>ชื่อผู้ใช้</dt>
              <dd>{demo.username}</dd>
              <dt>รหัสผ่าน</dt>
              <dd>{demo.password}</dd>
            </dl>
            <Button onClick={useDemo} disabled={submitting} block>
              เข้าสู่ระบบด้วยบัญชีทดสอบ
            </Button>
          </section>
        )}
      </div>
    </main>
  );
}
