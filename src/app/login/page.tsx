import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoginForm } from "@/components/login/login-form";
import { Providers } from "@/components/providers";
import { safeNextPath } from "@/lib/auth/next-path";
import { authConfig } from "@/lib/auth/session";

export const metadata: Metadata = { title: "เข้าสู่ระบบ | Robolingo Webchat" };

async function LoginScreen({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  await connection();
  const config = authConfig();
  if (!config) redirect("/");

  return (
    <Providers>
      <LoginForm
        next={safeNextPath((await searchParams).next)}
        signup={config.signup}
        demo={config.demo ? { username: config.username, password: config.password } : null}
      />
    </Providers>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense>
      <LoginScreen searchParams={searchParams} />
    </Suspense>
  );
}
