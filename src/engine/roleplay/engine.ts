import { matchActions } from "../match";
import type { ActionDef, Reaction } from "../types";

// A spoken role play against one objection after another. Pure: the same words always give the same result.
// The pack names the steps, the words to avoid, each objection and the checklist. The engine decides what the
// homeowner says back and which checklist items the rep has shown, with the rep's own words as the evidence.

export interface Word { id: string; label: string; keywords: string[]; source?: string; review: string }
export interface Round { id: string; kind: string; objection: string; repeat: string; win: string; need: string[]; manual: string; source: string }
export interface Check { id: string; text: string; test: string }
export interface Roleplay {
  firstClose: string; maxTurns: number;
  actions: Word[]; avoid: Word[]; rounds: Round[]; lines: Record<string, string>; checklist: Check[];
}
export interface Said { round: number; text: string; ids: string[]; avoid: string[]; reply: string; reaction: Reaction; unclear?: boolean }
export interface RoundState { ack: boolean; ackFirst: boolean; done: Set<string> | string[]; won: boolean; lost: boolean; turns: number; closes: string[] }
export interface RpState { round: number; over: boolean; lastClose: string; rounds: { ack: boolean; ackFirst: boolean; done: string[]; won: boolean; lost: boolean; turns: number; closes: string[] }[]; log: Said[] }

const blank = () => ({ ack: false, ackFirst: true, done: [] as string[], won: false, lost: false, turns: 0, closes: [] as string[] });
const asDefs = (w: Word[]): ActionDef[] => w as unknown as ActionDef[];
const METHOD: Record<string, string> = { close_no: "no-oriented", close_alt: "alternative", close_assume: "assumptive" };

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
  const say = (reply: string, reaction: Reaction, extra: Partial<Said> = {}) => s.log.push({ round: s.round, text, ids: heard.ids, avoid: heard.avoid, reply, reaction, ...extra });
  const next = () => { s.round += 1; if (s.round >= rp.rounds.length) s.over = true; };

  // Unclear: she asks again and nothing changes. A mishearing is never scored.
  if (!heard.ids.length && !heard.avoid.length) { say(rp.lines.unclear, "open", { unclear: true }); return s; }

  r.turns += 1;
  const closes = heard.ids.filter((id) => id in METHOD).map((id) => METHOD[id]);
  const acked = heard.ids.includes("ack");
  if (!r.ack && !acked && heard.ids.length) r.ackFirst = false; // responded before acknowledging
  if (acked) r.ack = true;
  for (const id of heard.ids) if (!r.done.includes(id)) r.done.push(id);
  r.closes.push(...closes);

  if (heard.avoid.length) { r.lost = true; say(rp.lines.avoid, "folded"); next(); return s; }

  const different = closes.some((m) => m !== s.lastClose);
  const has = (need: string) => (need === "reclose" ? different : need === "ack" ? r.ack : r.done.includes(need));
  if (def.need.every(has)) {
    r.won = true;
    if (closes.length) s.lastClose = closes.find((m) => m !== s.lastClose) ?? s.lastClose;
    const last = s.round === rp.rounds.length - 1;
    say(last ? `${def.win} ${rp.lines.end}` : def.win, last ? "happy" : "lean");
    next();
    return s;
  }
  if (r.turns >= rp.maxTurns) { r.lost = true; say(rp.lines.timeout, "folded"); next(); return s; }
  if (closes.length && !different) say(rp.lines.same, "sceptical");
  else if (closes.length && !r.ack) say(def.repeat, "folded");
  else if (heard.ids.includes("fff")) say(rp.lines.fff, "lean");
  else if (heard.ids.includes("question")) say(rp.lines.question, "open");
  else if (acked) say(rp.lines.ack, "open");
  else say(def.repeat, "hesitate");
  return s;
}

export interface CheckResult { id: string; text: string; state: "shown" | "not_yet" | "not_tested"; evidence: string[] }
export interface Signoff { checks: CheckResult[]; avoided: { label: string; source: string; text: string }[]; won: number; rounds: number; signed: boolean }

/** The sign-off sheet. Each item is shown, not yet, or not tested, with the rep's own words as the evidence. */
export function signoff(s: RpState, rp: Roleplay): Signoff {
  const heard = s.log.filter((l) => !l.unclear);
  const saying = (id: string) => heard.filter((l) => l.ids.includes(id)).map((l) => l.text);
  const checks: CheckResult[] = rp.checklist.map((c) => {
    if (c.test === "not_tested") return { id: c.id, text: c.text, state: "not_tested", evidence: [] };
    let ok = false, evidence: string[] = [];
    if (c.test === "ack_all") { ok = s.rounds.every((r) => r.ack && r.ackFirst); evidence = saying("ack"); }
    else if (c.test === "reclose_different") {
      const lines = heard.filter((l) => l.ids.some((id) => id in METHOD));
      ok = s.rounds.some((r) => r.won && r.closes.length > 0); evidence = lines.map((l) => l.text);
    } else { const id = c.test.replace("did:", ""); evidence = saying(id); ok = evidence.length > 0; }
    return { id: c.id, text: c.text, state: ok ? "shown" : "not_yet", evidence: ok ? evidence.slice(0, 2) : [] };
  });
  const avoided = heard.flatMap((l) => l.avoid.map((id) => { const w = rp.avoid.find((a) => a.id === id)!; return { label: w.label, source: w.source ?? "", text: l.text }; }));
  const tested = checks.filter((c) => c.state !== "not_tested");
  return { checks, avoided, won: s.rounds.filter((r) => r.won).length, rounds: rp.rounds.length, signed: tested.every((c) => c.state === "shown") && !avoided.length };
}
