import type { Roleplay } from "../engine/roleplay/engine";
import client from "./clients/rebuild-relief/client.json";
import week from "./clients/rebuild-relief/week.json";
import base from "./clients/rebuild-relief/roleplay.json";
import nonnegotiables from "./clients/rebuild-relief/nonnegotiables.json";
import manual from "./clients/rebuild-relief/manual.json";
import sample from "./clients/rebuild-relief/sample.json";
import compliance from "./clients/rebuild-relief/compliance.json";
import modules from "./clients/rebuild-relief/modules.json";
import fieldmanual from "./clients/rebuild-relief/fieldmanual.json";
import areas from "./clients/rebuild-relief/areas.json";
import board from "./clients/rebuild-relief/board.json";

// The Rebuild Relief concept pack: the Rebuild Ready field week, with the day four role plays built.
// Each scenario is one homeowner. The steps, the action words and the wording to avoid are shared.
const { scenarios: list, ...shared } = base;
export type Scenario = (typeof list)[number] & typeof shared & Roleplay;
const scenarios = list.map((s) => ({ ...shared, ...s })) as unknown as Scenario[];

export const rebuild = { client, week, roleplay: scenarios[0], scenarios, nonnegotiables, manual, sample, compliance, modules, fieldmanual, areas, board };
