import { validateSignature, type webhook } from "@line/bot-sdk";
import { lineConfig } from "@/lib/env";
import { errorResponse } from "@/lib/errors";
import { inbox } from "@/lib/inbox";

export async function POST(request: Request) {
  try {
    const { channelSecret } = lineConfig();
    const signature = request.headers.get("x-line-signature");
    const body = await request.text();

    if (!signature || !validateSignature(body, channelSecret, signature)) {
      return Response.json({ error: { code: "invalid_signature", message: "Invalid signature" } }, { status: 401 });
    }

    const payload = JSON.parse(body) as webhook.CallbackRequest;
    await inbox().ingest(payload.events ?? []);
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
