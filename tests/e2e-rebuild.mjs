// Headless playthrough of the Rebuild Relief day-one concept. Build first with VITE_PACK=rebuild-relief.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/node-tools/node_modules/playwright")); }

const BASE = process.env.SITE_URL ?? "http://localhost:4176";
mkdirSync("tests/shots", { recursive: true });
const lesson = JSON.parse(readFileSync("src/content/clients/rebuild-relief/lesson.json", "utf8"));
const rightText = new Map(lesson.steps.map((s) => [s.id, s.options.find((o) => o.right).text]));

let server;
if (!process.env.SITE_URL) {
  server = spawn("npx", ["vite", "preview", "--port", "4176", "--strictPort"], { stdio: "ignore" });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 250)); }
}
const fail = (m) => { console.error("FAIL", m); process.exitCode = 1; };
const browser = await chromium.launch();

async function run(w, h, good, shots) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(`${BASE}/?seed=7`);
  await page.getByRole("button", { name: "Start day 1" }).waitFor({ timeout: 15000 });
  await page.waitForTimeout(800);
  if (shots) await page.screenshot({ path: `tests/shots/rebuild-home-${w}.png`, fullPage: true });
  await page.getByRole("button", { name: "Start day 1" }).click();
  if (shots) await page.screenshot({ path: `tests/shots/rebuild-see-${w}.png`, fullPage: true });
  await page.getByRole("button", { name: /Got it/ }).click();
  for (const step of lesson.steps) {
    const want = rightText.get(step.id);
    const all = await page.locator(".rr-opts button").allTextContents();
    if (all.length !== 3) fail(`${step.id} offered ${all.length} replies`);
    const pick = good ? want : all.find((t) => t !== want);
    await page.locator(".rr-opts button", { hasText: new RegExp(`^${pick.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) }).click();
    if (step.part === "spot") {
      if (shots && step.id === "spot_1") await page.screenshot({ path: `tests/shots/rebuild-spot-${w}.png`, fullPage: true });
      await page.getByRole("button", { name: "Next", exact: true }).click();
    } else if (shots && step.id === "use_1") await page.screenshot({ path: `tests/shots/rebuild-use-${w}.png` });
  }
  const title = await page.locator("h1").textContent();
  if (good && title !== "Strong.") fail(`${w} all right ended with: ${title}`);
  if (!good && title !== "Needs work.") fail(`${w} all wrong ended with: ${title}`);
  if (!(await page.locator(".rr-quote cite").count())) fail("the debrief quotes no manual section");
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) fail(`${w} debrief scrolls sideways`);
  if (shots) await page.screenshot({ path: `tests/shots/rebuild-debrief-${w}.png`, fullPage: true });
  await page.getByRole("button", { name: "See the trainer view" }).click();
  if (!(await page.getByText("You", { exact: true }).count())) fail("the trainer view does not show the learner");
  if (shots) await page.screenshot({ path: `tests/shots/rebuild-team-${w}.png`, fullPage: true });
  if (errors.length) fail(`${w} errors: ${errors.join(" | ")}`);
  console.log("ok", good ? "all right" : "all wrong", `${w}x${h}`);
  await page.close();
}
await run(390, 844, true, true);
await run(820, 1180, true, false);
await run(390, 844, false, false);
await browser.close();
server?.kill();
console.log(process.exitCode ? "E2E FAILED" : "E2E PASSED");
