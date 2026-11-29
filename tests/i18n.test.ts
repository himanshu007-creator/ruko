import { describe, expect, it } from "vitest";
import { ui } from "../src/lib/i18n";
import { LANGS } from "../src/lib/types";

const GURMUKHI = /[਀-੿]/;
const DEVANAGARI = /[ऀ-ॿ]/;

describe("ui(): the screen follows the elder where we have written the strings", () => {
  it("answers Hindi in Devanagari", () => {
    expect(ui("verdictHigh", "hi-IN")).toBe("धोखा");
    expect(ui("hangUpNow", "hi-IN")).toMatch(DEVANAGARI);
  });

  it("answers Punjabi in Gurmukhi, not English", () => {
    expect(ui("verdictHigh", "pa-IN")).toBe("ਠੱਗੀ");
    expect(ui("hangUpNow", "pa-IN")).toMatch(GURMUKHI);
    expect(ui("dontPayEver", "pa-IN")).toMatch(GURMUKHI);
  });

  it("falls back to English for a language whose chrome is not written yet", () => {
    // Tamil has no hand-written UI, so the screen stays English. The reply and the voice are
    // still translated at runtime. This test exists so that stops being silently true.
    expect(ui("verdictHigh", "ta-IN")).toBe("SCAM");
  });

  it("never returns an empty string for any key in any language", () => {
    for (const lang of LANGS) {
      for (const key of ["verdictHigh", "verdictMedium", "verdictLow", "done", "yes", "no"] as const) {
        expect(ui(key, lang).trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("keeps placeholders substitutable in Punjabi", () => {
    const out = ui("familyTold", "pa-IN", { family: "Rahul" });
    expect(out).toContain("Rahul");
    expect(out).not.toContain("{family}");
  });
});
