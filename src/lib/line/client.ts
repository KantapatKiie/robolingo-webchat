import "server-only";
import { LineBotClient } from "@line/bot-sdk";
import { lineConfig } from "@/lib/env";

let client: LineBotClient | undefined;
let clientToken: string | undefined;

export function lineClient() {
  const { channelAccessToken } = lineConfig();
  if (!client || clientToken !== channelAccessToken) {
    client = LineBotClient.fromChannelAccessToken({ channelAccessToken });
    clientToken = channelAccessToken;
  }
  return client;
}
