import { mulberry32 } from "../rng";

// A short lesson: a run of situations, each with three replies. Pure. The pack says which reply is right and why.

export interface LessonOption { id: string; text: string; right: boolean; quote: string; review: string }
export interface LessonStep { id: string; part: "spot" | "use"; who: string; ask: string; text: string; options: LessonOption[]; review: string }
export interface Answer { step: string; optionId: string; right: boolean }
export interface LessonState { seed: number; at: number; answers: Answer[] }
export type LessonAction = { type: "answer"; ids: string[] };

export function start(seed: number): LessonState {
  return { seed, at: 0, answers: [] };
}

export function reduce(s: LessonState, a: LessonAction, steps: LessonStep[]): LessonState {
  const step = steps[s.at];
  const picked = step?.options.find((o) => a.ids.includes(o.id));
  if (!step || !picked) return s; // unclear input changes nothing
  return { ...s, at: s.at + 1, answers: [...s.answers, { step: step.id, optionId: picked.id, right: picked.right }] };
}

/** The replies for the current situation, mixed by the seed so the right one has no fixed place. */
export function optionsFor(s: LessonState, steps: LessonStep[]): LessonOption[] {
  const list = [...(steps[s.at]?.options ?? [])];
  const rand = mulberry32((s.seed + 1) * 7919 + s.at * 104729);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function score(s: LessonState, steps: LessonStep[]): { right: number; total: number; band: "strong" | "getting_there" | "needs_work" } {
  const right = s.answers.filter((a) => a.right).length, total = steps.length;
  const share = total ? right / total : 0;
  return { right, total, band: share >= 0.8 ? "strong" : share >= 0.5 ? "getting_there" : "needs_work" };
}
