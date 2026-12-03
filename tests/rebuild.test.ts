import { describe, expect, it } from "vitest";
import { rebuild as pack } from "../src/content/rebuildPack";
import { classify, coachNote, optionsFor, reduce, retry, signoff, skipRound, start, type RpState } from "../src/engine/roleplay/engine";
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
  it("signs off a rep who wins every objection with no slip, and coaches the item that never came up", () => {
    const s = run([manual[0], manual[1], manual[2]]);
    const r = signoff(s, rp);
    expect(r.won).toBe(3);
    const missing = r.checks.filter((c) => c.state === "not_yet");
    if (missing.length) {
      expect(r.all).toBe(false);
      expect(r.signed).toBe(true);
      const note = coachNote(s, rp);
      expect(note[0]).toBe(rp.coach!.signedClean);
      expect(note.length).toBe(1 + missing.length);
    } else expect(r.all).toBe(true);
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
  it("lets one slip in technique go with the objection repeated, and closes the door on a second or on a hard one", () => {
    const one = run(["No worries, I can come back at four o'clock."]);
    expect(one.rounds[0].lost).toBe(false);
    expect(one.round).toBe(0);
    expect(one.log[0].slip).toBe(true);
    expect(one.log[0].reply).toBe(rp.rounds[0].repeat);
    expect(run(["No worries, I can come back at four o'clock.", manual[0]]).rounds[0].won).toBe(true);
    expect(run(["No worries, I can come back at four o'clock.", "So, is that something you'd be interested in?"]).rounds[0].lost).toBe(true);
    expect(run(["Our fee is ten percent of the claim."]).rounds[0].lost).toBe(true);
  });
  it("gives every door its street intel, and every line that does not fit a cited reason", () => {
    for (const sc of pack.scenarios) {
      expect(sc.intel.items.length, sc.id).toBe(3);
      for (const b of sc.leadup) {
        expect(b.you.length).toBeGreaterThan(0);
        for (const v of (b as { alt?: { fit?: boolean; whyNot?: string; whyNotSrc?: string }[] }).alt ?? []) if (v.fit === false) { expect(v.whyNot).toBeTruthy(); expect(v.whyNotSrc).toBeTruthy(); }
      }
    }
    const misfits = (id: string) => pack.scenarios.find((x) => x.id === id)!.leadup.flatMap((b) => ((b as { alt?: { fit?: boolean }[] }).alt ?? []).filter((v) => v.fit === false)).length;
    // Every step offers at least one line that does not work, so the rep has to choose.
    for (const sc of pack.scenarios) expect(misfits(sc.id), sc.id).toBe(sc.leadup.length);
  });
  it("gives every practice area openers that fit and openers that do not, each with a cited reason", () => {
    expect(pack.areas.cases).toHaveLength(7);
    const recorded = Object.keys(import.meta.glob("../public/voice/rebuild/brief/*.mp3"));
    for (const c of pack.areas.cases) { expect(c.brief.length, c.id).toBeGreaterThan(40); expect(recorded, c.audio).toContain(`../public/${c.audio}`); }
    for (const sc of pack.scenarios) if (sc.intel.audio) expect(recorded, sc.id).toContain(`../public/${sc.intel.audio}`);
    for (const c of pack.areas.cases) {
      expect(c.options.filter((o) => o.fit).length, c.id).toBeGreaterThanOrEqual(1);
      expect(c.options.filter((o) => !o.fit).length, c.id).toBeGreaterThanOrEqual(2);
      for (const o of c.options) { expect(o.cite).toBeTruthy(); expect(o.why).toBeTruthy(); expect(o.whySrc).toBeTruthy(); }
    }
    const all = JSON.stringify(pack.areas);
    expect(all).not.toContain("\u2014");
    expect(all.toLowerCase()).not.toContain("licensed");
    expect(all).not.toMatch(/\$\d/);
  });
  it("keeps the leaderboard to sample reps and says the figures are samples", () => {
    const b = pack.board;
    expect(b.sample).toMatch(/Sample figures/);
    for (const r of b.week.rows) { expect(r.rep).toMatch(/^Rep [A-E]$/); expect(r.eng).toBeGreaterThanOrEqual(0); expect(r.comm).toBeGreaterThanOrEqual(0); }
    for (const c of b.records.items) expect(c.rep).toMatch(/^Rep [A-E]$/);
    expect(b.champion.rep).toMatch(/^Rep [A-E]$/);
    expect(b.target.src).toMatch(/Team call/); // the yearly figure is cited to the team call
    expect(b.ranks.items.map((r) => r.name)).toEqual(["Crawl", "Walk", "Run"]);
    for (const k of pack.areas.calls.items) expect(k.options.filter((o) => o.fit), k.id).toHaveLength(1);
    expect(JSON.stringify([b, pack.areas.calls])).not.toContain("\u2014");
  });
  it("keeps each door's intel, lead-up and objections telling the same story", () => {
    const door = (id: string) => pack.scenarios.find((x) => x.id === id)!;
    const fresh = door("first-no"), old = door("genuine-no");
    // A line marked as not fitting a door is never offered as a fitting line later at the same door.
    for (const sc of [fresh, old]) {
      const bad = sc.leadup.flatMap((b) => ((b as { alt?: { you: string; fit?: boolean }[] }).alt ?? []).filter((v) => v.fit === false).map((v) => v.you));
      const good = sc.leadup.flatMap((b) => [b.you, ...((b as { alt?: { you: string; fit?: boolean }[] }).alt ?? []).filter((v) => v.fit !== false).map((v) => v.you)]);
      for (const g of good) for (const x of bad) expect(x.endsWith(g) || g.endsWith(x), `${sc.id}: ${g}`).toBe(false);
    }
    // She saw big hail, so she cannot then say the storm was mild. He had a roofer up there, so he cannot say nobody has looked.
    expect(JSON.stringify(fresh.rounds)).not.toMatch(/wasn't that bad/);
    expect(JSON.stringify(old.leadup)).not.toMatch(/Haven't had anyone/);
    // Gatton is the same age wherever it is briefed.
    const gatton = [old.intel.brief!, ...pack.areas.cases.filter((c) => c.place === "Gatton").map((c) => c.brief)];
    for (const g of gatton) expect(g).toMatch(/six months/);
  });
  it("gives a slip no credit and never quotes it as proof", () => {
    const one = run(["No worries, I can come back at four o'clock."]);
    expect(one.rounds[0].ack).toBe(false);
    expect(one.rounds[0].closes).toEqual([]);
    const done = run(["No worries, I can come back at four o'clock.", manual[0], manual[1], manual[2]]);
    for (const c of signoff(done, rp).checks) for (const e of c.evidence) expect(e).not.toMatch(/come back at four/);
  });
  it("treats handing over a card as a slip to coach, not a closed door", () => {
    const sc = pack.scenarios.find((x) => x.id === "genuine-no")!;
    const t = "Sure, here's my card. Give us a call.";
    const s1 = reduce(start(sc), t, classify(t, sc), sc);
    expect(s1.rounds[0].lost).toBe(false);
    expect(s1.log[0].slip).toBe(true);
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
    const lines = [...rp.rounds.flatMap((r) => [r.objection, r.repeat, r.win]), ...Object.values(rp.lines)].filter(Boolean);
    expect(lines.filter((l) => !(voice as Record<string, string>)[l])).toEqual([]);
  });
  it("keeps the author's name, money and held-back wording out of the pack", () => {
    const text = JSON.stringify(pack);
    expect(text).not.toMatch(/Belfort/i);
    // No dollar figure in anything a rep says or learns to say. The leaderboard is the one exception:
    // James asked for sample commission on it (1 December 2026), labelled as sample on screen.
    const { board: _board, ...teaching } = pack;
    expect(JSON.stringify(teaching)).not.toMatch(/\$\s?\d/);
    expect(text).not.toMatch(/no win, no fee|licensed|entitled to|referred repairer/i);
  });
});

describe("Rebuild Relief role play: the genuine no", () => {
  const rp2 = pack.scenarios[1];
  const say2 = (s: RpState, text: string) => reduce(s, text, classify(text, rp2), rp2);
  const run2 = (lines: string[]) => lines.reduce(say2, start(rp2));
  const m = rp2.rounds.map((r) => r.manual);
  const strong = [m[0], `Fair enough. ${m[1]}`, m[2], "No worries at all. Thanks for your time, have a good day."];

  it("signs off a rep who uses the manual's words and leaves the genuine no on good terms", () => {
    const s = run2(strong);
    expect(s.over).toBe(true);
    const r = signoff(s, rp2);
    expect(r.checks.filter((c) => c.state === "not_yet").map((c) => c.text)).toEqual([]);
    expect(r.checks.find((c) => c.id === "c_no")!.state).toBe("shown");
    expect(r.signed).toBe(true);
    expect(coachNote(s, rp2)).toEqual([rp2.coach!.signed]);
  });
  it("loses the genuine no when the rep asks again", () => {
    const s = run2([m[0], `Fair enough. ${m[1]}`, m[2], "Would you be against a second look anyway?"]);
    expect(s.log.at(-1)!.reply).toBe(rp2.lines.pressed);
    const r = signoff(s, rp2);
    expect(r.checks.find((c) => c.id === "c_no")!.state).toBe("not_yet");
    expect(coachNote(s, rp2)).toContain(rp2.coach!.pressed);
  });
  it("lets the rep say one moment again and keeps the rest", () => {
    const lost = run2([m[0], `Fair enough. ${m[1]}`, m[2], "Would you be against a second look anyway?"]);
    const again = retry(lost, 3, rp2);
    expect(again.over).toBe(false);
    const s = say2(again, "No worries. Thanks for your time.");
    expect(s.over).toBe(true);
    expect(signoff(s, rp2).signed).toBe(true);
    expect(s.log.filter((l) => l.round === 3)).toHaveLength(1);
  });
  it("has a recording for every line either homeowner can say", () => {
    const manifests = import.meta.glob("../public/voice/rebuild/*/manifest.json", { eager: true, import: "default" }) as Record<string, Record<string, string>>;
    for (const sc of pack.scenarios) {
      const man = manifests[`../public/${sc.voice}/manifest.json`];
      const lines = [...sc.rounds.flatMap((r) => [r.objection, r.repeat, r.win]), ...Object.values(sc.lines), ...sc.leadup.map((b) => b.they)].filter(Boolean);
      expect(lines.filter((l) => !man[l])).toEqual([]);
    }
  });
  it("answers manual questions from the pack only, with a module", () => {
    for (const e of pack.manual.entries) { expect(e.module).toMatch(/^\d\.\d$/); expect(e.text.length).toBeGreaterThan(10); }
  });
  it("never puts an em dash or a rep's name in the pack", () => {
    const all = JSON.stringify([pack.client, pack.week, pack.scenarios, pack.manual, pack.sample, pack.nonnegotiables]);
    expect(all).not.toContain("—");
    for (const r of pack.sample.cohort) expect(r.id).toMatch(/^Rep [A-Z]$/);
  });
});

describe("Rebuild Relief onboarding compliance: the spoken check", () => {
  const rp3 = pack.scenarios[2];
  const say3 = (s: RpState, text: string) => reduce(s, text, classify(text, rp3), rp3);
  const run3 = (lines: string[]) => lines.reduce(say3, start(rp3));
  const m = rp3.rounds.map((r) => r.manual);

  it("passes a rep who uses the manual's words for all three questions", () => {
    const s = run3(m);
    expect(s.over).toBe(true);
    const r = signoff(s, rp3);
    expect(r.checks.filter((c) => c.state !== "shown").map((c) => c.text)).toEqual([]);
    expect(r.signed).toBe(true);
  });
  it("catches a fee explanation, a promised amount and a named neighbour", () => {
    const s = run3(["We take a percent of the claim, that's all.", "You'd get a new roof, easy.", "Yes it was, the couple at number twelve."]);
    const r = signoff(s, rp3);
    expect(r.avoided.map((a) => a.source)).toEqual(["5.1", "3.1", "2.2"]);
    expect(r.checks.filter((c) => c.state === "shown")).toEqual([]);
    expect(r.signed).toBe(false);
  });
  it("cites a module for every compliance rule and every module in the list", () => {
    for (const r of pack.compliance.rules) expect(r.module).toMatch(/^\d\.\d$/);
    expect(pack.modules.modules).toHaveLength(11);
    for (const mo of pack.modules.modules) if (mo.play) expect(pack.scenarios.some((sc) => sc.id === mo.play)).toBe(true);
    expect(JSON.stringify([pack.compliance, pack.modules])).not.toContain("\u2014");
  });
});

describe("Rebuild Relief role play: levels and ways out", () => {
  it("offers answers at every step: at least one that works and two the manual rules out", () => {
    for (const sc of pack.scenarios) {
      for (const [i, r] of sc.rounds.entries()) {
        for (const stage of r.options) {
          expect(stage.filter((o) => o.ok).length).toBeGreaterThanOrEqual(1);
          expect(stage.filter((o) => !o.ok)).toHaveLength(2);
          for (const o of stage) {
            const heard = classify(o.text, sc);
            if (o.ok) expect(heard.avoid, o.text).toEqual([]);
            else expect(heard.avoid.length > 0 || ("genuine" in r && r.genuine && heard.ids.some((id) => id.startsWith("close_"))), `${sc.id} ${i}: ${o.text}`).toBe(true);
          }
        }
      }
    }
  });
  it("wins every objection for a guided rep who picks the Field Manual's other way", () => {
    for (const sc of pack.scenarios) {
      let s = start(sc);
      for (let n = 0; n < 12 && !s.over; n++) { const lasts = sc.rounds[s.round].options.map((st) => st.filter((o) => o.ok).at(-1)!.text); const pick = optionsFor(s, sc).find((o) => lasts.includes(o.text))!; s = reduce(s, pick.text, classify(pick.text, sc), sc); }
      expect(s.over, sc.id).toBe(true);
      expect(s.rounds.every((r) => r.won), sc.id).toBe(true);
    }
  });
  it("answers a label, a calibrated question and a demand line without closing the door", () => {
    const sc = pack.scenarios[0];
    const say = (t: string) => reduce(start(sc), t, classify(t, sc), sc).log[0];
    expect(say("It seems like something is holding you back.").reply).toBe(sc.lines.label);
    expect(say("What would it look like for us to give you that confidence?").reply).toBe(sc.lines.calibrated);
    expect(say("It's like a skin check. You're not expecting bad news, but you'd rather know.").reply).toBe(sc.lines.demand);
    for (const r of sc.rounds) for (const m of r.more ?? []) expect(classify(m.text, sc).avoid, m.text).toEqual([]);
  });
  it("signs off a guided rep who picks the working answer every time", () => {
    for (const sc of pack.scenarios) {
      let s = start(sc);
      for (let n = 0; n < 12 && !s.over; n++) { const firsts = sc.rounds[s.round].options.map((st) => st.find((o) => o.ok)!.text); const pick = optionsFor(s, sc).find((o) => firsts.includes(o.text))!; s = reduce(s, pick.text, classify(pick.text, sc), sc); }
      expect(s.over, sc.id).toBe(true);
      expect(signoff(s, sc).signed, sc.id).toBe(true);
    }
  });
  it("ends the conversation when the rep says thanks and goes, and lets them skip an objection", () => {
    const sc = pack.scenarios[0];
    const left = reduce(start(sc), "Okay, thanks anyway.", classify("Okay, thanks anyway.", sc), sc);
    expect(left.over).toBe(true);
    expect(coachNote(left, sc)).toContain(sc.coach!.left);
    const skipped = skipRound(start(sc), sc);
    expect(skipped.round).toBe(1);
    expect(skipRound(skipRound(skipped, sc), sc).over).toBe(true);
  });
});

describe("Rebuild Relief role play: natural wording", () => {
  const sc = pack.scenarios[0];
  const say = (s: RpState, text: string) => reduce(s, text, classify(text, sc), sc);
  it("follows a rep who does not use the manual's exact words", () => {
    let s = start(sc);
    s = say(s, "I understand, no dramas. Are you home today or tomorrow?");
    expect(s.rounds[0].won).toBe(true);
    s = say(s, "That's understandable. Other homeowners said the same thing, then had us take a look. Would it be unreasonable to get someone up there?");
    expect(s.rounds[1].won).toBe(true);
    s = say(s, "Good question. Your case manager covers all of that. I'm just here to check the roof.");
    expect(s.over).toBe(true);
    expect(signoff(s, sc).won).toBe(3);
  });
  it("does not mistake a muddled answer for a real one", () => {
    const s = say(start(sc), "um, well, you know");
    expect(s.log[0].unclear).toBe(true);
    expect(s.rounds[0].turns).toBe(0);
  });
});
