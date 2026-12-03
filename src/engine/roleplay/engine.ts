import { matchActions } from "../match";
import type { ActionDef, Reaction } from "../types";

// A spoken role play against one objection after another. Pure: the same words always give the same result.
// The pack names the steps, the words to avoid, each objection and the checklist. The engine decides what the
// homeowner says back and which checklist items the rep has shown, with the rep's own words as the evidence.

export interface Word { id: string; label: string; keywords: string[]; source?: string; hard?: boolean; review: string }
export interface Cite { quote: string; src: string }
export interface Round { id: string; kind: string; objection: string; repeat: string; win: string; need: string[]; manual: string; source: string; genuine?: boolean; options?: { text: string; ok: boolean }[][]; real?: Cite; more?: { text: string; src: string }[]; parts?: { step: string; text: string }[]; why?: Cite }
export interface Check { id: string; text: string; test: string }
export interface Roleplay {
  firstClose: string; maxTurns: number;
  actions: Word[]; avoid: Word[]; rounds: Round[]; lines: Record<string, string>; checklist: Check[]; coach?: Record<string, string>;
}
export interface Said { round: number; text: string; ids: string[]; avoid: string[]; reply: string; lines: string[]; reaction: Reaction; unclear?: boolean; pressed?: boolean; left?: boolean; slip?: boolean }
export interface RoundState { ack: boolean; ackFirst: boolean; done: Set<string> | string[]; won: boolean; lost: boolean; turns: number; closes: string[] }
export interface RpState { round: number; over: boolean; single?: boolean; lastClose: string; rounds: { ack: boolean; ackFirst: boolean; done: string[]; won: boolean; lost: boolean; turns: number; closes: string[]; slips?: number }[]; log: Said[] }

const blank = () => ({ ack: false, ackFirst: true, done: [] as string[], won: false, lost: false, turns: 0, closes: [] as string[], slips: 0 });
const asDefs = (w: Word[]): ActionDef[] => w as unknown as ActionDef[];
const METHOD: Record<string, string> = { close_no: "no-oriented", close_alt: "alternative", close_assume: "assumptive" };

/** Go back to one objection and say it again. The other objections keep their results. */
export function retry(prev: RpState, round: number, rp: Roleplay, single = true): RpState {
  const s: RpState = structuredClone(prev);
  s.rounds[round] = blank();
  s.log = s.log.filter((l) => l.round !== round);
  // The close that drew this objection is the last one that worked before it.
  s.lastClose = rp.firstClose;
  for (let i = 0; i < round; i++) { const c = s.rounds[i].won ? s.rounds[i].closes.at(-1) : undefined; if (c) s.lastClose = c; }
  return { ...s, round, over: false, single: single || prev.single };
}

export function start(rp: Roleplay): RpState {
  return { round: 0, over: false, lastClose: rp.firstClose, rounds: rp.rounds.map(blank), log: [] };
}

/** Classify the rep's words into the ids the pack allows. This is the job the AI classifier takes over later. */
export function classify(text: string, rp: Roleplay): { ids: string[]; avoid: string[] } {
  return { ids: matchActions(text, asDefs(rp.actions)), avoid: matchActions(text, asDefs(rp.avoid)) };
}

export function reduce(state: RpState, text: string, heard: { ids: string[]; avoid: string[] }, rp: Roleplay): RpState {
  if (state.over) return state;
  const s: RpState = structuredClone(state);
  const def = rp.rounds[s.round], r = s.rounds[s.round];
  const say = (reply: string | string[], reaction: Reaction, extra: Partial<Said> = {}) => {
    const lines = [reply].flat().filter(Boolean);
    s.log.push({ round: s.round, text, ids: heard.ids, avoid: heard.avoid, reply: lines.join(" "), lines, reaction, ...extra });
  };
  const next = () => { s.round += 1; if (s.single || s.round >= rp.rounds.length) s.over = true; };

  // Unclear: she asks again and nothing changes. A mishearing is never scored.
  if (!heard.ids.length && !heard.avoid.length) { say(rp.lines.unclear, "open", { unclear: true }); return s; }

  r.turns += 1;
  // A slip is dealt with first: nothing else said in the same breath earns credit.
  if (heard.avoid.length) {
    // One slip in technique cools the homeowner and the objection comes back. A second, or anything the pack marks as hard, closes the door.
    r.slips = (r.slips ?? 0) + heard.avoid.length;
    const hard = heard.avoid.some((id) => rp.avoid.find((a) => a.id === id)?.hard);
    if (hard || r.slips >= 2 || r.turns >= rp.maxTurns) { r.lost = true; say(rp.lines.avoid, "folded"); next(); return s; }
    say(def.repeat, "folded", { slip: true });
    return s;
  }
  const closes = heard.ids.filter((id) => id in METHOD).map((id) => METHOD[id]);
  const acked = heard.ids.includes("ack");
  if (def.need.includes("ack") && !r.ack && !acked && heard.ids.length) r.ackFirst = false; // responded before acknowledging
  if (acked) r.ack = true;
  for (const id of heard.ids) if (!r.done.includes(id)) r.done.push(id);
  r.closes.push(...closes);

  // A genuine no: asking again is pressing. The only way through is to thank them and go.
  if (def.genuine && closes.length) { r.lost = true; say(rp.lines.pressed, "folded", { pressed: true }); next(); return s; }

  // Saying thanks and nothing else is the rep leaving. The conversation ends here, it does not loop.
  if (!def.genuine && heard.ids.includes("thanks") && heard.ids.every((id) => id === "thanks" || id === "ack")) {
    r.lost = true; say(rp.lines.avoid, "folded", { left: true }); s.over = true; return s;
  }

  // The manual's rule: a different close from the first request. Each objection is practised on its own, so the first request is the one to beat.
  const different = closes.some((m) => m !== rp.firstClose);
  const has = (need: string) => (need === "reclose" ? different : need === "ack" ? r.ack : r.done.includes(need));
  if (def.need.every(has)) {
    r.won = true;
    if (closes.length) s.lastClose = closes.find((m) => m !== s.lastClose) ?? s.lastClose;
    const last = s.round === rp.rounds.length - 1;
    say(last ? [def.win, rp.lines.end] : def.win, last ? "happy" : "lean");
    next();
    return s;
  }
  if (r.turns >= rp.maxTurns) { r.lost = true; say(rp.lines.timeout, "folded"); next(); return s; }
  if (closes.length && !different) say(rp.lines.same, "sceptical");
  else if (closes.length && !r.ack) say(def.repeat, "folded");
  else if (heard.ids.includes("fff")) say(rp.lines.fff, "lean");
  else if (heard.ids.includes("question")) say(rp.lines.question, "open");
  // Any other move the pack gives the homeowner an answer for: a label, a calibrated question, and so on.
  else if (heard.ids.some((id) => id !== "ack" && rp.lines[id])) say(rp.lines[heard.ids.find((id) => id !== "ack" && rp.lines[id])!], "open");
  else if (acked) say(rp.lines.ack, "open");
  else say(def.repeat, "hesitate");
  return s;
}

/** The way out: move past an objection without answering it. It shows as not reached. */
export function skipRound(state: RpState, rp: Roleplay): RpState {
  const s: RpState = structuredClone(state);
  s.round += 1;
  if (s.single || s.round >= rp.rounds.length) s.over = true;
  return s;
}

/** The three answers offered at this point in an objection, in a fixed order that moves from one objection to the next. */
export function optionsFor(state: RpState, rp: Roleplay): { text: string; ok: boolean }[] {
  const def = rp.rounds[Math.min(state.round, rp.rounds.length - 1)], r = state.rounds[Math.min(state.round, rp.rounds.length - 1)];
  const stages = def.options ?? [];
  if (!stages.length) return [];
  const stage = stages[Math.min(r.turns, stages.length - 1)];
  const shift = (state.round + r.turns) % stage.length;
  return stage.map((_, i) => stage[(i + shift) % stage.length]);
}

export interface CheckResult { id: string; text: string; state: "shown" | "not_yet" | "not_tested"; evidence: string[] }
/** The coach note: short sentences built from engine facts and the pack's own wording. Nothing here is invented. */
export function coachNote(s: RpState, rp: Roleplay): string[] {
  const c = rp.coach ?? {}, r = signoff(s, rp), out: string[] = [];
  const fill = (t: string | undefined, v: Record<string, string | number>) => (t ?? "").replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
  if (r.signed && r.all) return [c.signed].filter(Boolean);
  if (r.signed) return [c.signedClean, ...r.checks.filter((k) => k.state === "not_yet").map((k) => fill(c.also, { item: k.text.toLowerCase() }))].filter(Boolean);
  out.push(fill(c.kept, { won: r.won, rounds: r.rounds }));
  for (const a of r.avoided) out.push(fill(c.avoid, { label: a.label }));
  if (s.log.some((l) => l.pressed)) out.push(c.pressed);
  if (s.log.some((l) => l.left)) out.push(c.left);
  if (s.rounds.some((x) => x.turns > 0 && (!x.ackFirst || !x.ack) && rp.rounds[s.rounds.indexOf(x)].need.includes("ack"))) out.push(c.late);
  const miss = r.checks.find((x) => x.state === "not_yet" && x.id !== "c_ack");
  if (miss) out.push(fill(c.next, { item: miss.text }));
  if (s.rounds.some((x) => x.lost)) out.push(c.again);
  return out.filter(Boolean);
}

export interface Signoff { checks: CheckResult[]; avoided: { label: string; source: string; text: string }[]; won: number; rounds: number; signed: boolean; all: boolean }

/** The sign-off sheet. Each item is shown, not yet, or not tested, with the rep's own words as the evidence. */
export function signoff(s: RpState, rp: Roleplay): Signoff {
  const heard = s.log.filter((l) => !l.unclear);
  // Evidence is the rep's clean words only. A line that also broke a rule is never quoted as proof.
  const saying = (id: string) => heard.filter((l) => l.ids.includes(id) && !l.avoid.length).map((l) => l.text);
  const checks: CheckResult[] = rp.checklist.map((c) => {
    if (c.test === "not_tested") return { id: c.id, text: c.text, state: "not_tested", evidence: [] };
    let ok = false, evidence: string[] = [];
    if (c.test === "ack_all") {
      // Every objection the rep answered whose response in the manual opens with an acknowledgement.
      const met = s.rounds.filter((r, i) => r.turns > 0 && rp.rounds[i].need.includes("ack"));
      ok = met.length > 0 && met.every((r) => r.ack && r.ackFirst); evidence = saying("ack");
    }
    else if (c.test === "reclose_different") {
      const lines = heard.filter((l) => !l.avoid.length && l.ids.some((id) => id in METHOD));
      ok = s.rounds.some((r) => r.won && r.closes.length > 0); evidence = lines.map((l) => l.text);
    } else if (c.test === "good_terms") {
      const no = rp.rounds.findIndex((r) => r.genuine);
      ok = no >= 0 && s.rounds[no].won; evidence = heard.filter((l) => l.round === no && l.ids.includes("thanks")).map((l) => l.text);
    } else if (c.test.startsWith("clean:")) {
      // Shown when the role play is finished and the ruled-out wording was never used.
      const id = c.test.replace("clean:", "");
      ok = s.over && !heard.some((l) => l.avoid.includes(id));
    } else { const id = c.test.replace("did:", ""); evidence = saying(id); ok = evidence.length > 0; }
    return { id: c.id, text: c.text, state: ok ? "shown" : "not_yet", evidence: ok ? evidence.slice(0, 2) : [] };
  });
  const avoided = heard.flatMap((l) => l.avoid.map((id) => { const w = rp.avoid.find((a) => a.id === id)!; return { label: w.label, source: w.source ?? "", text: l.text }; }));
  const tested = checks.filter((c) => c.state !== "not_tested");
  // Two ways to be signed off: every tested item shown, or every objection won with no slip at all.
  // On the second, an item that never came up is coaching for next time, not a fail.
  const all = tested.every((c) => c.state === "shown");
  // Only a "say this" item may be missing. Acknowledging first, asking again differently and leaving well are never waived.
  const waivable = (id: string) => rp.checklist.find((k) => k.id === id)?.test.startsWith("did:") ?? false;
  const clean = s.rounds.length > 0 && s.rounds.every((r) => r.won && !(r.slips ?? 0)) && tested.every((c) => c.state === "shown" || waivable(c.id));
  return { checks, avoided, won: s.rounds.filter((r) => r.won).length, rounds: rp.rounds.length, signed: (all || clean) && !avoided.length, all };
}
