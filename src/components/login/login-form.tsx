"use client";

import { LockOutlined, UserOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Input } from "antd";
import Link from "next/link";
import { useState } from "react";
import { api, ApiError } from "@/lib/client/api";
import { AuthShell } from "./auth-shell";
import styles from "./login.module.css";

interface Credentials {
  username: string;
  password: string;
}

interface LoginFormProps {
  next: string;
  demo: Credentials | null;
  signup: boolean;
}

export function LoginForm({ next, demo, signup }: LoginFormProps) {
  const [form] = Form.useForm<Credentials>();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async (values: Credentials) => {
    setSubmitting(true);
    setError(null);
    try {
      await api.login(values);
      window.location.replace(next);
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
    <AuthShell title="เข้าสู่ระบบ" lead="ตอบแชทลูกค้าที่ทักเข้ามาทาง LINE Official Account">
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

      {signup && (
        <p className={styles.switch}>
          ยังไม่มีบัญชี? <Link href={next === "/" ? "/register" : `/register?next=${encodeURIComponent(next)}`}>สมัครใช้งาน</Link>
        </p>
      )}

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
    </AuthShell>
  );
}
