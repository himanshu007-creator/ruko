import { describe, expect, it } from "vitest";
import { extractKeywords } from "@/lib/extract/keywords";
import { handleAnswers, handleCallEvent, handleSilence, handleTurn, newSession } from "@/lib/dialog/manager";
import type { SessionState } from "@/lib/types";

function say(s: SessionState, text: string) {
  const lastQ = s.state === "ASK" ? s.lastQuestion : null;
  return handleTurn(s, text, extractKeywords(text, lastQ));
}

const base = () => newSession({ lang: "en-IN", familyName: "Rahul", callContext: { inContacts: false } });

describe("dialogue", () => {
  it("a hard rule goes straight to a HIGH verdict and sends the alert", () => {
    const r = say(base(), "CBI officer says I am under digital arrest, send money now");
    expect(r.state.result?.risk).toBe("HIGH");
    expect(r.reply).toContain("This is a scam");
    expect(r.reply).toContain("Indian law has no digital arrest");
    expect(r.events.map((e) => e.type)).toEqual(["verdict", "send_alert"]);
    expect(r.state.state).toBe("CLOSE");
  });

  it("asks at most 3 questions, never the same one twice", () => {
    let r = say(base(), "someone called about my account");
    const asked: string[] = [];
    while (r.question) {
      asked.push(r.question);
      r = say(r.state, "pata nahi");
    }
    expect(asked).toEqual(["Q_MONEY", "Q_SECRECY", "Q_CREDENTIAL_APP"]);
    expect(new Set(asked).size).toBe(asked.length);
    expect(r.events[0]).toMatchObject({ type: "verdict" });
  });

  it("answers to questions build up to a HIGH verdict", () => {
    let r = say(base(), "bank se phone aaya tha");
    expect(r.question).toBe("Q_MONEY");
    r = say(r.state, "haan");
    expect(r.question).toBe("Q_SECRECY");
    r = say(r.state, "haan");
    expect(r.state.result?.risk).toBe("HIGH");
  });

  it("never says safe; LOW says no known pattern", () => {
    let r = say(base(), "my neighbour called about the society meeting");
    while (r.question) r = say(r.state, "no");
    expect(r.state.result?.risk).toBe("LOW");
    expect(r.reply).toContain("no known scam pattern");
    expect(r.reply.toLowerCase()).not.toContain("safe");
  });

  it("MEDIUM with a family contact offers an alert, and yes sends it", () => {
    let r = say(base(), "courier wala delivery OTP maang raha hai");
    while (r.question) r = say(r.state, "no");
    expect(r.state.result?.risk).toBe("MEDIUM");
    expect(r.reply).toContain("delivery OTP only at your door");
    expect(r.state.state).toBe("ALERT_OFFER");
    r = say(r.state, "haan");
    expect(r.events).toContainEqual({ type: "send_alert", moneySent: false });
  });

  it("voice cannot return to the call after HIGH", () => {
    const high = say(base(), "police said tell nobody and pay the fine now").state;
    const r = say(high, "wapas jao");
    expect(r.events).toEqual([]);
    expect(r.reply).toContain("touch \"Return to call\"");
  });

  it("voice can return to the call after LOW", () => {
    const r = say(base(), "wapas jao");
    expect(r.events).toContainEqual({ type: "command", command: "return_to_call" });
  });

  it("'I already paid' opens Golden Hour with a money-sent alert", () => {
    const r = say(base(), "maine paise bhej diye");
    expect(r.state.state).toBe("GOLDEN_HOUR");
    expect(r.events).toContainEqual({ type: "golden_hour" });
    expect(r.events).toContainEqual({ type: "send_alert", moneySent: true });
  });

  it("repeat and slower", () => {
    const first = say(base(), "bank se phone aaya");
    const again = say(first.state, "phir se");
    expect(again.reply).toBe(first.reply);
    const slow = say(first.state, "dhire");
    expect(slow.state.pace).toBe(0.7);
  });

  it("two empty turns show the language button; three show touch mode", () => {
    let r = handleTurn(base(), "", extractKeywords(""));
    expect(r.events).toEqual([]);
    r = handleTurn(r.state, "", extractKeywords(""));
    expect(r.events).toContainEqual({ type: "show_language" });
    r = handleTurn(r.state, "", extractKeywords(""));
    expect(r.events).toContainEqual({ type: "show_touch_mode" });
  });

  it("silence asks one yes/no question", () => {
    expect(handleSilence(base()).question).toBe("Q_MONEY");
  });

  it("caller hangs up: Ruko continues in after-call mode", () => {
    const r = handleCallEvent(base(), "caller_disconnected");
    expect(r.state.mode).toBe("after_call");
    expect(r.reply).toContain("Tell me the rest");
  });

  it("touch mode answers give a verdict", () => {
    const r = handleAnswers(base(), { authority: "other", moneyRequest: "yes", secrecyDemand: "yes" });
    expect(r.state.result?.risk).toBe("HIGH");
  });

  it("speaks Hindi in a Hindi profile", () => {
    const r = say(newSession({ lang: "hi-IN" }), "CBI wala paise maang raha hai");
    expect(r.reply).toContain("यह धोखा है");
  });

  it("no family: HIGH does not try to send an alert", () => {
    const r = say(newSession({ lang: "en-IN" }), "CBI wala paise maang raha hai");
    expect(r.events.map((e) => e.type)).toEqual(["verdict"]);
  });
});
