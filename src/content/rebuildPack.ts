import type { LessonStep } from "../engine/lesson/engine";
import client from "./clients/rebuild-relief/client.json";
import week from "./clients/rebuild-relief/week.json";
import quotes from "./clients/rebuild-relief/quotes.json";
import lesson from "./clients/rebuild-relief/lesson.json";
import team from "./clients/rebuild-relief/team.json";

// The Rebuild Relief concept pack: week one of field onboarding, with day one built.
export interface Quote { id: string; text: string; section: string; review: string }
export const rebuild = {
  client,
  week,
  quotes: quotes as Quote[],
  lesson: { ...lesson, steps: lesson.steps as LessonStep[] },
  team,
};
export const quoteOf = (id: string): Quote => rebuild.quotes.find((q) => q.id === id)!;
