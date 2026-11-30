// Headless playthrough of the Rebuild Relief day four role play. Build first with VITE_PACK=rebuild-relief.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node-tools/node_modules/playwright")); }

const BASE = process.env.SITE_URL ?? "http://localhost:4176";
mkdirSync("tests/shots", { recursive: true });
const rp = JSON.parse(readFileSync("src/content/clients/rebuild-relief/roleplay.json", "utf8"));
const manual = rp.rounds.map((r) => r.manual);

let server;
if (!process.env.SITE_URL) {
  server = spawn("npx", ["vite", "preview", "--port", "4176", "--strictPort"], { stdio: "ignore" });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 250)); }
}
const fail = (m) => { console.error("FAIL", m); process.exitCode = 1; };
const browser = await chromium.launch();

async function run(w, h, lines, want, shots) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("requestfailed", (r) => errors.push("failed " + r.url()));
  await page.goto(BASE);
  await page.getByRole("button", { name: "Start the role play" }).click({ timeout: 15000 });
  if (shots) await page.screenshot({ path: `tests/shots/rebuild-brief-${w}.png`, fullPage: true });
  await page.getByRole("button", { name: "Go to the door" }).click();
  for (const [i, line] of lines.entries()) {
    await page.locator("#say:not([disabled])").waitFor({ timeout: 20000 });
    if (shots && i === 0) { await page.waitForTimeout(1500); await page.screenshot({ path: `tests/shots/rebuild-door-${w}.png` }); }
    await page.fill("#say", line);
    await page.getByRole("button", { name: "Say it" }).click();
  }
  await page.locator(".rr-table").first().waitFor({ timeout: 30000 });
  const title = (await page.locator("h1").textContent()).trim();
  if (title !== want) fail(`${w} ended with "${title}", wanted "${want}"`);
  if (!(await page.getByText("You said:").count())) fail("the sign-off shows none of the rep's words");
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) fail(`${w} sign-off scrolls sideways`);
  if (shots) await page.screenshot({ path: `tests/shots/rebuild-signoff-${w}.png`, fullPage: true });
  if (errors.length) fail(`${w} errors: ${errors.join(" | ")}`);
  console.log("ok", want, `${w}x${h}`);
  await page.close();
}
const strong = ["Fair enough. Do you mind if I ask a question? Setting time aside, does what we do make sense to you?", manual[0], manual[1], manual[2]];
await run(390, 844, strong, "Signed off", true);
await run(820, 1180, strong, "Signed off", false);
await run(390, 844, [manual[0], "No worries, I can come back at four o'clock.", "That's not true. Your premiums go up every year anyway."], "Not yet", false);
await browser.close();
server?.kill();
console.log(process.exitCode ? "E2E FAILED" : "E2E PASSED");
