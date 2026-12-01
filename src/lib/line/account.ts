import "server-only";
import { cacheLife } from "next/cache";
import type { OfficialAccount } from "@/domain/chat";
import { lineClient } from "./client";

export async function officialAccount(): Promise<OfficialAccount> {
  "use cache";
  cacheLife("hours");

  const info = await lineClient().getBotInfo();
  return {
    basicId: info.basicId,
    displayName: info.displayName,
    pictureUrl: info.pictureUrl,
    addFriendUrl: `https://line.me/R/ti/p/${encodeURIComponent(info.basicId)}`,
  };
}
