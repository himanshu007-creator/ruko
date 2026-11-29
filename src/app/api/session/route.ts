import { z } from "zod";
import { newSession } from "@/lib/dialog/manager";
import { LANGS } from "@/lib/types";
import { createSession, rateLimited } from "@/server/sessions";

const Body = z.object({
  mode: z.enum(["in_call_hold", "after_call", "touch_only"]).default("in_call_hold"),
  lang: z.enum(LANGS).default("hi-IN"),
  callContext: z
    .object({
      inContacts: z.boolean().nullable().default(null),
      international: z.boolean().nullable().default(null),
      videoCall: z.boolean().default(false),
      numberSource: z.enum(["contacts", "bill", "web_search", "sms_link", "unknown_caller", "unknown"]).default("unknown"),
    })
    .default({ inContacts: null, international: null, videoCall: false, numberSource: "unknown" }),
  elderName: z.string().max(60).default(""),
  familyName: z.string().max(60).nullable().default(null),
  autoAlert: z.boolean().default(true),
});

export async function POST(request: Request) {
  if (rateLimited(request, "session", 10)) return Response.json({ error: "rate_limited" }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const b = parsed.data;
  const state = newSession({ ...b, hasFamily: Boolean(b.familyName) });
  const { sessionId, sessionToken } = createSession(state);
  return Response.json({ sessionId, sessionToken, session: state }, { status: 201 });
}
