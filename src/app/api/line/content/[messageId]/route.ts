import { Readable } from "node:stream";
import { errorResponse, fromLineError } from "@/lib/errors";
import { lineClient } from "@/lib/line/client";
import { lineMessageId, parseOrThrow } from "@/lib/validation";

export async function GET(_request: Request, context: RouteContext<"/api/line/content/[messageId]">) {
  try {
    const messageId = parseOrThrow(lineMessageId, (await context.params).messageId);
    const { body, httpResponse } = await lineClient()
      .getMessageContentWithHttpInfo(messageId)
      .catch((error: unknown) => {
        throw fromLineError(error);
      });

    return new Response(Readable.toWeb(body) as ReadableStream, {
      headers: {
        "Content-Type": httpResponse.headers.get("content-type") ?? "application/octet-stream",
        "Cache-Control": "private, max-age=604800, immutable",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
