import { errorResponse } from "@/lib/errors";
import { inbox } from "@/lib/inbox";
import { lineUserId, parseOrThrow, sendMessageInput } from "@/lib/validation";

export async function GET(_request: Request, context: RouteContext<"/api/conversations/[userId]/messages">) {
  try {
    const userId = parseOrThrow(lineUserId, (await context.params).userId);
    return Response.json(await inbox().thread(userId), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: RouteContext<"/api/conversations/[userId]/messages">) {
  try {
    const userId = parseOrThrow(lineUserId, (await context.params).userId);
    const input = parseOrThrow(sendMessageInput, await request.json().catch(() => null));
    return Response.json(await inbox().sendText(userId, input), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
