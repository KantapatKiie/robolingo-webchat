import { requireAuth, signInInput, startSession } from "@/lib/auth/service";
import { errorResponse } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { config, auth } = requireAuth();
    const input = parseOrThrow(signInInput, await request.json().catch(() => null));
    await startSession(config, await auth.authenticate(input));
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
