// One build carries one client. After a Rebuild Relief build, remove every other client's art and voice from dist.
import { existsSync, readdirSync, rmSync } from "node:fs";
const KEEP = { "rebuild-relief": ["rebuild"] };
const keep = KEEP[process.env.VITE_PACK ?? ""];
if (keep) {
  for (const dir of ["dist/art", "dist/voice"]) {
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) if (!keep.includes(name)) { rmSync(`${dir}/${name}`, { recursive: true, force: true }); console.log(`pruned ${dir}/${name}`); }
  }
}
