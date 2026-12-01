import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoginForm } from "@/components/login/login-form";
import { Providers } from "@/components/providers";
import { authConfig } from "@/lib/auth/session";

function safeNext(value: string | string[] | undefined) {
  const next = Array.isArray(value) ? value[0] : value;
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

async function LoginScreen({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  await connection();
  const config = authConfig();
  if (!config) redirect("/");

  const next = safeNext((await searchParams).next);
  return (
    <Providers>
      <LoginForm next={next} demo={config.demo ? { username: config.username, password: config.password } : null} />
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
