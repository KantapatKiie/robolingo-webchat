"use client";

import { LockOutlined, UserOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Input } from "antd";
import Link from "next/link";
import { useState } from "react";
import { api, ApiError } from "@/lib/client/api";
import { AuthShell } from "./auth-shell";
import styles from "./login.module.css";

interface SignUpValues {
  username: string;
  password: string;
  confirm: string;
}

export function RegisterForm({ next }: { next: string }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signUp = async ({ username, password }: SignUpValues) => {
    setSubmitting(true);
    setError(null);
    try {
      await api.register({ username, password });
      window.location.replace(next);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "สมัครใช้งานไม่สำเร็จ");
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="สมัครใช้งาน" lead="สร้างบัญชีเพื่อเข้ามาตอบแชทลูกค้าในเว็บแชทนี้">
      {error && <Alert className={styles.alert} type="error" title={error} showIcon />}

      <Form<SignUpValues> layout="vertical" requiredMark={false} onFinish={signUp} disabled={submitting}>
        <Form.Item
          label="ชื่อผู้ใช้"
          name="username"
          extra="3–32 ตัว ใช้ได้เฉพาะ a-z, 0-9 และ _"
          normalize={(value: string) => value.toLowerCase()}
          rules={[
            { required: true, message: "กรอกชื่อผู้ใช้" },
            { pattern: /^[a-z0-9_]{3,32}$/, message: "ชื่อผู้ใช้ต้องมี 3–32 ตัว ใช้ได้เฉพาะ a-z, 0-9 และ _" },
          ]}
        >
          <Input prefix={<UserOutlined aria-hidden />} autoComplete="username" autoFocus size="large" />
        </Form.Item>
        <Form.Item
          label="รหัสผ่าน"
          name="password"
          rules={[
            { required: true, message: "กรอกรหัสผ่าน" },
            { min: 8, message: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร" },
          ]}
        >
          <Input.Password prefix={<LockOutlined aria-hidden />} autoComplete="new-password" size="large" />
        </Form.Item>
        <Form.Item
          label="ยืนยันรหัสผ่าน"
          name="confirm"
          dependencies={["password"]}
          rules={[
            { required: true, message: "กรอกรหัสผ่านอีกครั้ง" },
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                !value || value === getFieldValue("password")
                  ? Promise.resolve()
                  : Promise.reject(new Error("รหัสผ่านทั้งสองช่องไม่ตรงกัน")),
            }),
          ]}
        >
          <Input.Password prefix={<LockOutlined aria-hidden />} autoComplete="new-password" size="large" />
        </Form.Item>
        <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
          สมัครและเข้าสู่ระบบ
        </Button>
      </Form>

      <p className={styles.switch}>
        มีบัญชีแล้ว? <Link href={next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`}>เข้าสู่ระบบ</Link>
      </p>
    </AuthShell>
  );
}
