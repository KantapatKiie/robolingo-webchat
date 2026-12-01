import { headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { Inbox } from "@/components/inbox/inbox";
import { InboxSkeleton } from "@/components/inbox/inbox-skeleton";
import { Providers } from "@/components/providers";
import { SetupNotice } from "@/components/setup-notice";
import { currentUser } from "@/lib/auth/service";
import { missingConfig } from "@/lib/env";
import { inbox } from "@/lib/inbox";
import { officialAccount } from "@/lib/line/account";

async function webhookUrl() {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3000";
  const protocol = list.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}/api/line/webhook`;
}

async function InboxScreen() {
  await connection();
  const missing = missingConfig();
  if (missing.length > 0) return <SetupNotice missing={missing} webhookUrl={await webhookUrl()} />;

  const [oa, conversations, user] = await Promise.all([
    officialAccount().catch((error: unknown) => {
      console.error("Failed to load LINE bot info", error);
      return null;
    }),
    inbox().conversations(),
    currentUser(),
  ]);
  return (
    <Providers>
      <Inbox oa={oa} initialConversations={conversations} user={user} />
    </Providers>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<InboxSkeleton />}>
      <InboxScreen />
    </Suspense>
  );
}
