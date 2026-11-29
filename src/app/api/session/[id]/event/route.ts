import { z } from "zod";
import { handleCallEvent, handleSilence } from "@/lib/dialog/manager";
import { respond, unauthorized } from "@/server/respond";
import { getSession } from "@/server/sessions";

const Body = z.object({
  event: z.enum(["caller_disconnected", "returned_to_call", "elder_disconnected", "silence"]),
});

/** Call events from the phone, and the 10-second silence prompt. */
export async function POST(request: Request, ctx: RouteContext<"/api/session/[id]/event">) {
  const { id } = await ctx.params;
  const entry = getSession(id, request);
  if (!entry) return unauthorized();
  const parsed = Body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const { event } = parsed.data;
  const out = event === "silence" ? handleSilence(entry.state) : handleCallEvent(entry.state, event);
  return respond(entry, out);
}
