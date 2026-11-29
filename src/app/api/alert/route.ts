import { z } from "zod";
import { buildAlertText, buildChoiceUpdate } from "@/lib/alert";
import { PLAYBOOK_IDS } from "@/lib/types";
import { getSession, rateLimited, takeAlertSlot } from "@/server/sessions";
import { sendTelegram } from "@/server/telegram";

const Body = z.object({
  sessionId: z.string().uuid(),
  kind: z.enum(["alert", "choice_update"]).default("alert"),
  risk: z.enum(["HIGH", "MEDIUM", "LOW"]),
  elderName: z.string().max(60),
  callerNumber: z.string().max(20),
  inContacts: z.boolean().nullable(),
  playbook: z.enum(PLAYBOOK_IDS),
  firedSignals: z.array(z.string().max(40)).max(20),
  moneySent: z.boolean(),
  elderChoice: z.enum(["disconnected", "returned", "on_hold", "called_family", "called_1930", "pending"]),
  at: z.string().datetime().optional(),
});

/**
 * Family alert. The server rebuilds the text from structured fields (no free text from the
 * client), sends it to Telegram, and never logs the caller number.
 */
export async function POST(request: Request) {
  if (rateLimited(request, "alert", 10)) return Response.json({ error: "rate_limited" }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const b = parsed.data;
  if (!getSession(b.sessionId, request)) return Response.json({ error: "unauthorized" }, { status: 401 });

  const text =
    b.kind === "choice_update"
      ? buildChoiceUpdate(b.elderName, b.elderChoice)
      : buildAlertText({ ...b, at: b.at ? new Date(b.at) : new Date() });
  if (b.kind === "alert" && !takeAlertSlot(b.sessionId)) return Response.json({ sent: false, reason: "limit" });
  const result = await sendTelegram(text);
  return Response.json({ ...result, text });
}
