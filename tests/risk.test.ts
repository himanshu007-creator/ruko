import { describe, expect, it } from "vitest";
import { defaultCallContext, emptySignals, evaluate, isPlainDeliveryOtp, scoreSignals } from "@/lib/risk/engine";
import type { CallContext, Signals } from "@/lib/types";

const sig = (s: Partial<Signals>): Signals => ({ ...emptySignals(), ...s });
const ctx = (c: Partial<CallContext> = {}): CallContext => ({ ...defaultCallContext(), ...c });

describe("hard rules", () => {
  it("H1: police + money is HIGH digital arrest", () => {
    const r = evaluate(sig({ authority: "cbi", moneyRequest: "yes" }), ctx());
    expect(r).toMatchObject({ risk: "HIGH", hardRule: "H1", playbook: "digital_arrest" });
  });
  it("H1: court + secrecy alone is HIGH", () => {
    expect(evaluate(sig({ authority: "court", secrecyDemand: "yes" }), ctx()).hardRule).toBe("H1");
  });
  it("H1: TRAI + stay on call + sim block uses the SIM playbook", () => {
    const r = evaluate(sig({ authority: "trai", stayOnCallDemand: "yes", threat: "sim_block" }), ctx());
    expect(r).toMatchObject({ risk: "HIGH", playbook: "sim_block_trai" });
  });
  it("H1 does not fire for a bank asking for money", () => {
    expect(evaluate(sig({ authority: "bank", moneyRequest: "yes" }), ctx()).hardRule).toBeNull();
  });
  it("H2: a bank OTP request is HIGH with the bank playbook", () => {
    const r = evaluate(sig({ authority: "bank", credentialRequest: "yes", credentialKind: "bank_otp" }), ctx());
    expect(r).toMatchObject({ risk: "HIGH", hardRule: "H2", playbook: "bank_kyc_block" });
  });
  it("H3: a remote app request is HIGH", () => {
    expect(evaluate(sig({ remoteAppRequest: "yes" }), ctx())).toMatchObject({ risk: "HIGH", hardRule: "H3" });
  });
  it("H4: gift card and crypto are HIGH", () => {
    expect(evaluate(sig({ payMethod: "gift_card" }), ctx()).hardRule).toBe("H4");
    expect(evaluate(sig({ payMethod: "crypto" }), ctx()).hardRule).toBe("H4");
  });
  it("H5: a drugs-parcel threat is HIGH", () => {
    expect(evaluate(sig({ threat: "parcel_drugs" }), ctx())).toMatchObject({ risk: "HIGH", playbook: "parcel_drugs_customs" });
  });
  it("H6: a relative in danger + money is HIGH", () => {
    const r = evaluate(sig({ threat: "relative_in_danger", moneyRequest: "yes" }), ctx());
    expect(r).toMatchObject({ risk: "HIGH", hardRule: "H6", playbook: "relative_emergency" });
  });
});

describe("delivery OTP correction", () => {
  const courier = sig({ authority: "courier", credentialRequest: "yes", credentialKind: "delivery_otp" });
  it("is MEDIUM, never HIGH", () => {
    expect(isPlainDeliveryOtp(courier)).toBe(true);
    expect(evaluate(courier, ctx({ inContacts: false }))).toMatchObject({ risk: "MEDIUM", playbook: "delivery_otp" });
  });
  it("becomes HIGH if the courier also asks for money", () => {
    expect(evaluate({ ...courier, moneyRequest: "yes" }, ctx()).risk).toBe("HIGH");
  });
  it("a courier asking for a bank OTP is HIGH", () => {
    expect(evaluate({ ...courier, credentialKind: "bank_otp" }, ctx()).risk).toBe("HIGH");
  });
});

describe("score bands", () => {
  it("6 or more is HIGH", () => {
    // money 3 + urgency 1 + authority 1 + not in contacts 1 = 6
    const r = evaluate(sig({ authority: "bank", moneyRequest: "yes", urgency: "yes" }), ctx({ inContacts: false }));
    expect(r).toMatchObject({ risk: "HIGH", score: 6, hardRule: null });
  });
  it("3 to 5 is MEDIUM", () => {
    expect(evaluate(sig({ moneyRequest: "yes" }), ctx()).risk).toBe("MEDIUM");
  });
  it("2 or less is LOW, and LOW uses the generic playbook", () => {
    const r = evaluate(sig({ authority: "courier" }), ctx({ inContacts: false }));
    expect(r).toMatchObject({ risk: "LOW", score: 2, playbook: "generic" });
  });
  it("empty signals are LOW with score 0", () => {
    expect(evaluate(emptySignals(), ctx())).toMatchObject({ risk: "LOW", score: 0 });
  });
});

describe("call context and number source", () => {
  it("an international number adds 2", () => {
    expect(scoreSignals(emptySignals(), ctx({ international: true })).score).toBe(2);
  });
  it("a saved contact subtracts 1", () => {
    expect(scoreSignals(emptySignals(), ctx({ inContacts: true })).score).toBe(-1);
  });
  it("a number from a web search raises the risk", () => {
    const base = sig({ authority: "bank", moneyRequest: "yes" });
    expect(evaluate(base, ctx()).risk).toBe("MEDIUM");
    expect(evaluate({ ...base, numberSource: "web_search" }, ctx()).risk).toBe("HIGH");
  });
  it("a number from a bill lowers the risk", () => {
    const base = sig({ authority: "bank", moneyRequest: "yes", urgency: "yes" });
    expect(evaluate(base, ctx({ inContacts: false })).risk).toBe("HIGH");
    expect(evaluate({ ...base, numberSource: "bill" }, ctx({ inContacts: false })).risk).toBe("MEDIUM");
  });
  it("what the elder says about the source wins over the phone's guess", () => {
    const s = sig({ numberSource: "sms_link" });
    expect(scoreSignals(s, ctx({ numberSource: "contacts" })).fired).toContain("riskyNumberSource");
  });
  it("a video call adds 1", () => {
    expect(scoreSignals(emptySignals(), ctx({ videoCall: true })).score).toBe(1);
  });
});

describe("determinism", () => {
  it("returns the same result for the same input", () => {
    const s = sig({ authority: "police", threat: "arrest", urgency: "yes" });
    expect(evaluate(s, ctx())).toEqual(evaluate(s, ctx()));
  });
});

describe("playbook selection", () => {
  it("one weak signal does not pick a specific playbook", () => {
    expect(evaluate(sig({ moneyRequest: "yes", urgency: "yes" }), ctx({ inContacts: false })).playbook).toBe("generic");
  });
});
