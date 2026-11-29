import { describe, expect, it } from "vitest";
import { rebuild as pack } from "../src/content/rebuildPack";
import { optionsFor, reduce, score, start } from "../src/engine/lesson/engine";

const steps = pack.lesson.steps;
const quoteIds = new Set(pack.quotes.map((q) => q.id));

describe("Rebuild Relief day one", () => {
  it("gives every situation three replies, one of them right, each tied to a manual quote", () => {
    for (const s of steps) {
      expect(s.options.length, s.id).toBe(3);
      expect(s.options.filter((o) => o.right).length, s.id).toBe(1);
      expect(s.options.filter((o) => !quoteIds.has(o.quote)).map((o) => o.id)).toEqual([]);
    }
  });
  it("cites a manual section for every quote and marks everything for review", () => {
    expect(pack.quotes.filter((q) => !/^[A-C]\d+$/.test(q.section) || q.review !== "pending")).toEqual([]);
    expect(steps.filter((s) => s.review !== "pending")).toEqual([]);
  });
  it("never names the author in a heading, and keeps money out", () => {
    const text = JSON.stringify(pack);
    expect(text).not.toMatch(/Belfort/i);
    expect(text).not.toMatch(/\$\s?\d/);
  });
  it("does not give the right reply away by its length", () => {
    const worded = steps.filter((s) => s.part === "use");
    const longest = worded.filter((s) => s.options.every((o) => o.right || o.text.length < s.options.find((x) => x.right)!.text.length)).length;
    expect(longest).toBeLessThanOrEqual(Math.ceil(worded.length / 2));
  });
  it("scores all right as strong and all wrong as needs work, the same way every time", () => {
    const play = (good: boolean) => steps.reduce((s, step) => reduce(s, { type: "answer", ids: [step.options.find((o) => o.right === good)!.id] }, steps), start(4));
    expect(score(play(true), steps)).toMatchObject({ right: steps.length, band: "strong" });
    expect(score(play(false), steps).band).toBe("needs_work");
    expect(play(true)).toEqual(play(true));
  });
  it("ignores a reply that is not on offer, and mixes the order by seed", () => {
    const s = start(4);
    expect(reduce(s, { type: "answer", ids: ["nope"] }, steps)).toBe(s);
    expect(optionsFor(s, steps)).toEqual(optionsFor(s, steps));
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map((n) => optionsFor(start(n), steps)[0].id)).size).toBeGreaterThan(1);
  });
});
