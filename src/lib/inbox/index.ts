import "server-only";
import { lineClient } from "@/lib/line/client";
import { inboxStore } from "@/lib/store";
import { createInbox } from "./service";

export function inbox() {
  return createInbox({ store: inboxStore(), line: lineClient() });
}
