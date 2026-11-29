import { z } from "zod";
import { handleAnswers } from "@/lib/dialog/manager";
import { respond, unauthorized } from "@/server/respond";
import { getSession } from "@/server/sessions";

const tri = z.enum(["yes", "no", "unknown"]);
const Answers = z.object({
  answers: z
    .object({
      authority: z.enum(["other", "unknown"]),
      moneyRequest: tri,
      secrecyDemand: tri,
      stayOnCallDemand: tri,
      credentialRequest: tri,
      credentialKind: z.enum(["unknown"]),
      remoteAppRequest: tri,
      moneyAlreadySent: tri,
    })
    .partial(),
});

/** Touch mode (Flow E): yes/no buttons instead of speech. */
export async function POST(request: Request, ctx: RouteContext<"/api/session/[id]/answers">) {
  const { id } = await ctx.params;
  const entry = getSession(id, request);
  if (!entry) return unauthorized();
  const parsed = Answers.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  return respond(entry, handleAnswers(entry.state, parsed.data.answers));
}
