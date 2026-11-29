import { randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { resolveLlm, resolveStt, sessionKey } from "@/server/config";
import { buildGroqForm, cleanWhisper, transcribeGroq, whisperLanguage } from "@/server/groq";
import { seal, unseal } from "@/server/seal";

const envOf = (vars: Record<string, string>) => (k: string) => vars[k];

describe("provider resolution", () => {
  it("no keys: keywords and browser speech", () => {
    expect(resolveLlm(envOf({}))).toBeNull();
    expect(resolveStt(envOf({}))).toBe("browser");
  });
  it("a Groq key alone powers the LLM and speech-to-text", () => {
    const e = envOf({ GROQ_API_KEY: "gsk_test" });
    expect(resolveLlm(e)).toMatchObject({ kind: "groq", baseUrl: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b" });
    expect(resolveStt(e)).toBe("groq");
  });
  it("GROQ_MODEL overrides the model", () => {
    expect(resolveLlm(envOf({ GROQ_API_KEY: "k", GROQ_MODEL: "openai/gpt-oss-20b" }))?.model).toBe("openai/gpt-oss-20b");
  });
  it("an explicit LLM key wins over Groq; Sarvam wins for speech", () => {
    const e = envOf({ GROQ_API_KEY: "g", LLM_API_KEY: "o", SARVAM_API_KEY: "s" });
    expect(resolveLlm(e)?.kind).toBe("openai-compatible");
    expect(resolveStt(e)).toBe("sarvam");
  });
  it("the session key is stable for the same secret (all Vercel instances agree)", () => {
    const e = envOf({ SESSION_SECRET: "abc" });
    expect(sessionKey(e).equals(sessionKey(e))).toBe(true);
    const g = envOf({ GROQ_API_KEY: "g" });
    expect(sessionKey(g).equals(sessionKey(g))).toBe(true);
    expect(sessionKey(e).equals(sessionKey(g))).toBe(false);
  });
});

describe("sealed session tokens", () => {
  const key = randomBytes(32);
  it("round-trips", () => {
    const t = seal({ id: "x", n: 1 }, key);
    expect(unseal(t, key)).toEqual({ id: "x", n: 1 });
  });
  it("rejects a changed token", () => {
    const t = seal({ id: "x", alerts: 0 }, key);
    const raw = Buffer.from(t, "base64url");
    raw[14] ^= 1;
    expect(unseal(raw.toString("base64url"), key)).toBeNull();
  });
  it("rejects another key and garbage", () => {
    expect(unseal(seal({ a: 1 }, key), randomBytes(32))).toBeNull();
    expect(unseal("not-a-token", key)).toBeNull();
  });
});

describe("Groq Whisper", () => {
  it("maps languages to ISO-639-1", () => {
    expect(whisperLanguage("hi-IN")).toBe("hi");
    expect(whisperLanguage("od-IN")).toBe("or");
  });
  it("builds the multipart request", () => {
    const f = buildGroqForm(new Blob(["x"]), "hi-IN", false, "whisper-large-v3");
    expect(f.get("model")).toBe("whisper-large-v3");
    expect(f.get("language")).toBe("hi");
    expect(f.get("temperature")).toBe("0");
    expect(String(f.get("prompt"))).toContain("CBI");
    expect(buildGroqForm(new Blob(["x"]), "hi-IN", true).get("language")).toBeNull();
  });
  it("calls the API with a bearer key and returns the text", async () => {
    const fetchMock = vi.fn(async () => Response.json({ text: " Ye CBI wala hai " }));
    const r = await transcribeGroq(new Blob(["x"]), "hi-IN", false, fetchMock as unknown as typeof fetch, "gsk_test");
    expect(r.text).toBe("Ye CBI wala hai");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.groq.com/openai/v1/audio/transcriptions");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer gsk_test");
  });
  it("throws key_not_set without a key", async () => {
    await expect(transcribeGroq(new Blob(["x"]), "hi-IN", false, fetch, undefined)).rejects.toThrow("key_not_set");
  });
  it("drops Whisper's silence hallucinations", () => {
    expect(cleanWhisper("Thank you for watching!")).toBe("");
    expect(cleanWhisper("paise bhej diye")).toBe("paise bhej diye");
  });
});

describe("alert route", () => {
  it("accepts the after-call caller label (regression: was rejected as too long)", async () => {
    const { POST } = await import("@/app/api/alert/route");
    const { createSession } = await import("@/server/sessions");
    const { newSession } = await import("@/lib/dialog/manager");
    const { defaultCallContext } = await import("@/lib/risk/engine");
    const state = newSession({ mode: "after_call", lang: "hi-IN", callContext: defaultCallContext(), elderName: "Kamla Devi", familyName: "Rahul", hasFamily: true, autoAlert: true });
    const { sessionId, sessionToken } = createSession(state);
    const res = await POST(
      new Request("http://x/api/alert", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({
          sessionId, kind: "alert", risk: "HIGH", elderName: "Kamla Devi", callerNumber: "Unknown (checked after the call)",
          inContacts: null, playbook: "bank_kyc_block", firedSignals: ["credentialRequest"], moneySent: false, elderChoice: "on_hold",
        }),
      }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { sent: boolean; reason?: string; sessionToken?: string };
    expect(body).toMatchObject({ sent: false, reason: "key_not_set" });
    expect(body.sessionToken).toBeTruthy();
  });
});
