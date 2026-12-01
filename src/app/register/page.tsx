import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { RegisterForm } from "@/components/login/register-form";
import { Providers } from "@/components/providers";
import { safeNextPath } from "@/lib/auth/next-path";
import { authConfig } from "@/lib/auth/session";

export const metadata: Metadata = { title: "สมัครใช้งาน | Robolingo Webchat" };

async function RegisterScreen({ searchParams }: { searchParams: PageProps<"/register">["searchParams"] }) {
  await connection();
  const config = authConfig();
  if (!config) redirect("/");
  if (!config.signup) redirect("/login");

  return (
    <Providers>
      <RegisterForm next={safeNextPath((await searchParams).next)} />
    </Providers>
  );
}

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <Suspense>
      <RegisterScreen searchParams={searchParams} />
    </Suspense>
  );
}
