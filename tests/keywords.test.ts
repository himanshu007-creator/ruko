import { describe, expect, it } from "vitest";
import { answerKind, extractAmount, extractKeywords } from "@/lib/extract/keywords";

describe("keyword extractor", () => {
  it("reads the Hinglish digital-arrest story", () => {
    const e = extractKeywords("Ye CBI wala bol raha hai, mera Aadhaar case mein hai, paise maang raha hai.");
    expect(e.signals).toMatchObject({ authority: "cbi", threat: "legal_case", moneyRequest: "yes" });
    expect(e.command).toBe("none");
  });

  it("reads Devanagari", () => {
    const e = extractKeywords("पुलिस वाले ने कहा किसी को मत बताना और फ़ोन मत काटना, पैसे भेजो");
    expect(e.signals).toMatchObject({ authority: "police", secrecyDemand: "yes", stayOnCallDemand: "yes", moneyRequest: "yes" });
  });

  it("a 'don't tell' phrase does not cancel the money request next to it", () => {
    const e = extractKeywords("kisi ko mat batana paise bhejo");
    expect(e.signals).toMatchObject({ secrecyDemand: "yes", moneyRequest: "yes" });
  });

  it("ignores a keyword near a negation", () => {
    expect(extractKeywords("unhone paise nahi maange").signals.moneyRequest).toBeUndefined();
    expect(extractKeywords("They did not ask for money").signals.moneyRequest).toBeUndefined();
    expect(extractKeywords("OTP nahi manga").signals.credentialRequest).toBeUndefined();
  });

  it("negation does not cross a sentence boundary", () => {
    const e = extractKeywords("Police nahi bola. Paise bhejo bola.");
    expect(e.signals.moneyRequest).toBe("yes");
    expect(e.signals.authority).toBeUndefined();
  });

  it("finds remote apps, gift cards and video calls", () => {
    expect(extractKeywords("AnyDesk download karne ko bola").signals.remoteAppRequest).toBe("yes");
    expect(extractKeywords("google play gift card mangwaya").signals).toMatchObject({ payMethod: "gift_card", moneyRequest: "yes" });
    expect(extractKeywords("video call pe uniform mein tha").signals).toMatchObject({ channel: "video_call", fakeDocuments: "yes" });
  });

  it("a courier OTP is a delivery OTP", () => {
    const e = extractKeywords("Amazon delivery wala OTP maang raha hai");
    expect(e.signals).toMatchObject({ authority: "courier", credentialRequest: "yes", credentialKind: "delivery_otp" });
  });

  it("a bank OTP stays a bank OTP", () => {
    expect(extractKeywords("SBI se phone hai, OTP batao").signals.credentialKind).toBe("bank_otp");
  });

  it("reads the number source", () => {
    expect(extractKeywords("maine google pe customer care number search kiya").signals.numberSource).toBe("web_search");
    expect(extractKeywords("number bill pe likha tha").signals.numberSource).toBe("bill");
  });

  it("money already sent", () => {
    const e = extractKeywords("maine 50 hazaar bhej diye");
    expect(e.signals).toMatchObject({ moneyAlreadySent: "yes", amountInr: 50000 });
    expect(e.command).toBe("paid");
  });
});

describe("commands", () => {
  it.each([
    ["call kaato", "disconnect"],
    ["phir se bolo", "repeat"],
    ["dhire boliye", "slower"],
    ["wapas jao", "return_to_call"],
    ["Rahul ko phone karo", "call_family"],
    ["1930 pe call karo", "call_1930"],
  ])("%s → %s", (text, command) => {
    expect(extractKeywords(text).command).toBe(command);
  });

  it("'don't disconnect' inside a story is not a disconnect command", () => {
    expect(extractKeywords("he said don't disconnect the call").command).toBe("none");
    expect(extractKeywords("bola phone mat kaat do").command).toBe("none");
  });
});

describe("answers", () => {
  it.each([
    ["haan", "yes"],
    ["हाँ जी", "yes"],
    ["haan bola tha na", "yes"],
    ["nahi", "no"],
    ["bilkul nahi", "no"],
    ["pata nahi", "dont_know"],
    ["I don't know", "dont_know"],
  ])("%s → %s", (text, kind) => {
    expect(answerKind(text)).toBe(kind);
  });

  it("a yes to Q_SECRECY sets the secrecy fields", () => {
    const e = extractKeywords("haan", "Q_SECRECY");
    expect(e.signals).toMatchObject({ secrecyDemand: "yes", stayOnCallDemand: "yes" });
  });

  it("a no to Q_MONEY sets moneyRequest to no", () => {
    expect(extractKeywords("nahi", "Q_MONEY").signals.moneyRequest).toBe("no");
  });
});

describe("amounts", () => {
  it.each([
    ["2 lakh", 200000],
    ["₹5000", 5000],
    ["50,000 rupees", 50000],
    ["10 hazaar", 10000],
  ])("%s → %d", (text, n) => {
    expect(extractAmount(text)).toBe(n);
  });
});

describe("money sent is not a money request", () => {
  it("'maine 50 hazaar bhej diye' is money sent only", () => {
    const e = extractKeywords("maine 50 hazaar bhej diye");
    expect(e.signals.moneyAlreadySent).toBe("yes");
    expect(e.signals.moneyRequest).toBeUndefined();
  });
  it("'maine paise bhej diye' is money sent only", () => {
    expect(extractKeywords("maine paise bhej diye").signals.moneyRequest).toBeUndefined();
  });
  it("an amount word alone is still a request", () => {
    expect(extractKeywords("do lakh maang raha hai").signals.moneyRequest).toBe("yes");
  });
});
