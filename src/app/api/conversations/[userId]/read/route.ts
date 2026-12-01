import { errorResponse } from "@/lib/errors";
import { inbox } from "@/lib/inbox";
import { lineUserId, parseOrThrow } from "@/lib/validation";

export async function POST(_request: Request, context: RouteContext<"/api/conversations/[userId]/read">) {
  try {
    const userId = parseOrThrow(lineUserId, (await context.params).userId);
    await inbox().markRead(userId);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
