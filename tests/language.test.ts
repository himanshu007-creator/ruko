import { describe, expect, it } from "vitest";
import { detectLang, normaliseSttLang } from "../src/lib/extract/language";
import { LANGS } from "../src/lib/types";

describe("detectLang: scripts that belong to one language", () => {
  const cases: [string, string, string][] = [
    ["Punjabi", "ਮੈਨੂੰ ਪੁਲਿਸ ਵਾਲੇ ਨੇ ਫ਼ੋਨ ਕੀਤਾ ਤੇ ਪੈਸੇ ਮੰਗੇ", "pa-IN"],
    ["Bengali", "পুলিশ বলে ফোন করেছে আর টাকা চাইছে", "bn-IN"],
    ["Gujarati", "પોલીસ કહીને ફોન કર્યો અને પૈસા માંગ્યા", "gu-IN"],
    ["Tamil", "போலீஸ் என்று சொல்லி பணம் கேட்டார்", "ta-IN"],
    ["Telugu", "పోలీసు అని చెప్పి డబ్బు అడిగారు", "te-IN"],
    ["Kannada", "ಪೊಲೀಸ್ ಎಂದು ಹೇಳಿ ಹಣ ಕೇಳಿದರು", "kn-IN"],
    ["Malayalam", "പോലീസ് എന്ന് പറഞ്ഞ് പണം ചോദിച്ചു", "ml-IN"],
    ["Odia", "ପୋଲିସ କହି ଫୋନ କରି ଟଙ୍କା ମାଗିଲେ", "od-IN"],
  ];
  for (const [name, text, expected] of cases) {
    it(`${name} is detected from any starting language`, () => {
      expect(detectLang(text, "hi-IN")).toBe(expected);
      expect(detectLang(text, "en-IN")).toBe(expected);
    });
  }
});

describe("detectLang: Devanagari is shared by Hindi and Marathi", () => {
  it("plain Devanagari reads as Hindi", () => {
    expect(detectLang("उसने कहा कि मैं सीबीआई से हूँ और पैसे भेजो", "en-IN")).toBe("hi-IN");
  });
  it("a Marathi marker moves to Marathi", () => {
    expect(detectLang("तो म्हणाला की मी पोलीस आहे आणि पैसे पाहिजे", "hi-IN")).toBe("mr-IN");
  });
  it("a Marathi speaker stays in Marathi without a marker", () => {
    expect(detectLang("त्याने फोन केला पैसे मागितले", "mr-IN")).toBe("mr-IN");
  });
});

describe("detectLang: Latin script is English or Hinglish", () => {
  it("plain English stays English", () => {
    expect(detectLang("the delivery boy is downstairs and wants the OTP for my parcel", "hi-IN")).toBe("en-IN");
  });
  it("Hinglish is Hindi, not English", () => {
    expect(detectLang("Ye CBI wala bol raha hai, paise maang raha hai", "en-IN")).toBe("hi-IN");
  });
  it("one stray Hindi word is not enough to switch", () => {
    expect(detectLang("he said the parcel from Mumbai was held by customs", "en-IN")).toBe("en-IN");
  });
});

describe("detectLang: refuses to guess", () => {
  it("leaves the language alone on silence", () => {
    expect(detectLang("", "hi-IN")).toBeNull();
  });
  it("leaves the language alone on a single short word", () => {
    expect(detectLang("haan", "hi-IN")).toBeNull();
    expect(detectLang("yes", "hi-IN")).toBeNull();
  });
  it("leaves the language alone on digits alone", () => {
    expect(detectLang("50000", "hi-IN")).toBeNull();
  });
});

describe("detectLang: the speech engine's own answer wins", () => {
  it("trusts a reported language over the script", () => {
    expect(detectLang("paise bhej do", "hi-IN", "ta-IN")).toBe("ta-IN");
  });
  it("ignores an unknown report and falls back to the script", () => {
    expect(detectLang("ਮੈਨੂੰ ਪੁਲਿਸ ਵਾਲੇ ਨੇ ਫ਼ੋਨ ਕੀਤਾ", "hi-IN", "unknown")).toBe("pa-IN");
  });
});

describe("normaliseSttLang", () => {
  it("accepts the exact code", () => expect(normaliseSttLang("pa-IN", LANGS)).toBe("pa-IN"));
  it("accepts a bare base code", () => expect(normaliseSttLang("pa", LANGS)).toBe("pa-IN"));
  it("maps Whisper's 'or' to Odia", () => expect(normaliseSttLang("or", LANGS)).toBe("od-IN"));
  it("rejects unknown and empty", () => {
    expect(normaliseSttLang("unknown", LANGS)).toBeNull();
    expect(normaliseSttLang(null, LANGS)).toBeNull();
    expect(normaliseSttLang("fr-FR", LANGS)).toBeNull();
  });
});
