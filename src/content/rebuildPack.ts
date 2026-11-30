import type { Roleplay } from "../engine/roleplay/engine";
import client from "./clients/rebuild-relief/client.json";
import week from "./clients/rebuild-relief/week.json";
import roleplay from "./clients/rebuild-relief/roleplay.json";

// The Rebuild Relief concept pack: the Rebuild Ready field week, with the day four role play built.
export const rebuild = { client, week, roleplay: roleplay as unknown as typeof roleplay & Roleplay };
