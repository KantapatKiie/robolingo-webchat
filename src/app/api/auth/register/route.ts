import { requireAuth, signUpInput, startSession } from "@/lib/auth/service";
import { errorResponse } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { config, auth } = requireAuth();
    const input = parseOrThrow(signUpInput, await request.json().catch(() => null));
    await startSession(config, await auth.register(input));
    return new Response(null, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
