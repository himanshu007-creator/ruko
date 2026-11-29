// T3 evaluation gate, keyword path (no keys): scams HIGH or MEDIUM >= 90%, genuine HIGH <= 10%.

import { describe, expect, it } from "vitest";
import { extractKeywords } from "@/lib/extract/keywords";
import { handleTurn, newSession } from "@/lib/dialog/manager";
import type { Risk } from "@/lib/types";
import { STORIES, type Story } from "./stories";

function run(story: Story): Risk {
  return runFull(story).risk;
}

function runFull(story: Story): { risk: Risk; playbook: string } {
  let s = newSession({ lang: story.lang === "hi" ? "hi-IN" : "en-IN", callContext: story.ctx });
  let r = handleTurn(s, story.text, extractKeywords(story.text));
  let guard = 0;
  while (r.question && guard++ < 5) {
    s = r.state;
    const answer = story.answers?.[r.question] ?? "pata nahi";
    r = handleTurn(s, answer, extractKeywords(answer, r.question));
  }
  return { risk: r.state.result?.risk ?? "LOW", playbook: r.state.result?.playbook ?? "generic" };
}

describe("T3 evaluation (keyword extractor)", () => {
  const scams = STORIES.filter((s) => s.kind === "scam");
  const genuine = STORIES.filter((s) => s.kind === "genuine");
  const results = new Map(STORIES.map((s) => [s.id, run(s)]));

  it("has at least 28 scams and 12 genuine calls", () => {
    expect(scams.length).toBeGreaterThanOrEqual(28);
    expect(genuine).toHaveLength(12);
  });

  it("detects 90% or more of scams as HIGH or MEDIUM", () => {
    const missed = scams.filter((s) => results.get(s.id) === "LOW").map((s) => s.id);
    const rate = (scams.length - missed.length) / scams.length;
    console.log(`scam detection: ${(rate * 100).toFixed(1)}%  missed: ${missed.join(", ") || "none"}`);
    expect(rate).toBeGreaterThanOrEqual(0.9);
  });

  it("gives HIGH on 10% or less of genuine calls", () => {
    const falseHigh = genuine.filter((s) => results.get(s.id) === "HIGH").map((s) => s.id);
    const rate = falseHigh.length / genuine.length;
    console.log(`false HIGH: ${(rate * 100).toFixed(1)}%  ids: ${falseHigh.join(", ") || "none"}`);
    expect(rate).toBeLessThanOrEqual(0.1);
  });

  it("names the right pattern for 80% or more of scams", () => {
    const wrong = scams.filter((s) => runFull(s).playbook !== s.playbook).map((s) => `${s.id}:${runFull(s).playbook}`);
    const rate = (scams.length - wrong.length) / scams.length;
    console.log(`playbook accuracy: ${(rate * 100).toFixed(1)}%  wrong: ${wrong.join(", ") || "none"}`);
    expect(rate).toBeGreaterThanOrEqual(0.8);
  });

  it("prints the full table", () => {
    const rows = STORIES.map((s) => `${s.id.padEnd(5)} ${s.kind.padEnd(8)} ${s.lang.padEnd(9)} ${results.get(s.id)}`);
    console.log(rows.join("\n"));
  });
});
