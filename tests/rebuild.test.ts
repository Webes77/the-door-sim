import { describe, expect, it } from "vitest";
import { rebuild as pack } from "../src/content/rebuildPack";
import { classify, reduce, signoff, start, type RpState } from "../src/engine/roleplay/engine";
import voice from "../public/voice/rebuild/homeowner1/manifest.json";

const rp = pack.roleplay;
const say = (s: RpState, text: string) => reduce(s, text, classify(text, rp), rp);
const run = (lines: string[]) => lines.reduce(say, start(rp));
const manual = rp.rounds.map((r) => r.manual);

describe("Rebuild Relief day four role play", () => {
  it("signs off a rep who uses the manual's own responses, plus the question and feel, felt, found", () => {
    const s = run(["Fair enough. Do you mind if I ask a question? Setting time aside, does what we do make sense to you?", manual[0], manual[1], manual[2]]);
    expect(s.over).toBe(true);
    const r = signoff(s, rp);
    expect(r.won).toBe(3);
    expect(r.checks.filter((c) => c.state === "not_yet").map((c) => c.text)).toEqual([]);
    expect(r.signed).toBe(true);
    expect(r.checks.find((c) => c.id === "c_no")!.state).toBe("not_tested");
  });
  it("keeps the rep's own words as the evidence", () => {
    const r = signoff(run([manual[0], manual[1], manual[2]]), rp);
    expect(r.checks.find((c) => c.id === "c_handoff")!.evidence[0]).toBe(manual[2]);
  });
  it("does not sign off a rep who skips the acknowledgement", () => {
    const s = run(["Would this afternoon or tomorrow morning suit you both?"]);
    expect(s.log[0].reply).toBe(rp.rounds[0].repeat);
    expect(signoff(run(["Would this afternoon or tomorrow morning suit you both?", manual[0], manual[1], manual[2]]), rp).signed).toBe(false);
  });
  it("loses the objection when the rep corrects her or explains premiums", () => {
    const s = run([manual[0], manual[1], "That's not true. Your premiums go up every year anyway."]);
    expect(s.rounds[2].lost).toBe(true);
    const r = signoff(s, rp);
    expect(r.avoided.map((a) => a.label)).toEqual(expect.arrayContaining(["Correcting the homeowner", "Explaining insurance or premiums"]));
    expect(r.signed).toBe(false);
  });
  it("pushes back when the rep repeats the close that drew the objection", () => {
    expect(run(["Fair enough. So which day suits you best?"]).log[0].reply).toBe(rp.lines.same);
  });
  it("changes nothing on words it cannot place", () => {
    const s = run(["Lovely weather we're having."]);
    expect(s.log[0].unclear).toBe(true);
    expect(s.rounds[0].turns).toBe(0);
  });
  it("gives up on an objection after the turn limit, and is the same every time", () => {
    const s = run(["Fair enough.", "Fair enough.", "Fair enough.", "Fair enough."]);
    expect(s.rounds[0].lost).toBe(true);
    expect(s.round).toBe(1);
    expect(run([manual[0], manual[1], manual[2]])).toEqual(run([manual[0], manual[1], manual[2]]));
  });
  it("has a recording for every line she can say", () => {
    const lines = [...rp.rounds.flatMap((r) => [r.objection, r.repeat, r.win]), ...Object.values(rp.lines)];
    expect(lines.filter((l) => !(voice as Record<string, string>)[l])).toEqual([]);
  });
  it("keeps the author's name, money and held-back wording out of the pack", () => {
    const text = JSON.stringify(pack);
    expect(text).not.toMatch(/Belfort/i);
    expect(text).not.toMatch(/\$\s?\d/);
    expect(text).not.toMatch(/no win, no fee|licensed|entitled to|referred repairer/i);
  });
});
