import { connection } from "next/server";
import { errorResponse } from "@/lib/errors";
import { inbox } from "@/lib/inbox";

export async function GET() {
  await connection();
  try {
    return Response.json(await inbox().conversations(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
