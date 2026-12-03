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
const [one, two, three] = rp.scenarios.map((sc) => sc.rounds.map((r) => r.manual));

let server;
if (!process.env.SITE_URL) {
  server = spawn("npx", ["vite", "preview", "--port", "4176", "--strictPort"], { stdio: "ignore" });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 250)); }
}
const fail = (m) => { console.error("FAIL", m); process.exitCode = 1; };
const browser = await chromium.launch();

async function run(w, h, scen, lines, want, shots, guided = false) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  // A briefing still loading when the page moves on is cancelled by the browser. That is not a failure.
  page.on("requestfailed", (r) => { if (!(r.failure()?.errorText === "net::ERR_ABORTED" && /\/voice\/rebuild\/brief\//.test(r.url()))) errors.push("failed " + r.url()); });
  const shot = async (name, full = true) => { if (shots) { await page.waitForTimeout(700); await page.screenshot({ path: `tests/shots/rebuild-${name}-${w}.png`, fullPage: full }); } };
  const wide = async (where) => { if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) fail(`${w} ${where} scrolls sideways`); };
  await page.goto(BASE);
  await page.locator(".rr-hero").waitFor({ timeout: 15000 });
  await shot("land"); await wide("landing");
  await page.getByRole("button", { name: "See it as a rep", exact: true }).click();
  // On a phone the sections sit in the bottom bar, on Home, or in the account sheet. On a desktop they are in the top menu.
  const phone = w < 640;
  const section = async (name, area) => {
    if (!phone || (await page.locator(".rr-tabbar").getByRole("button", { name, exact: true }).count())) return page.getByRole("button", { name, exact: true }).first().click();
    await page.locator(".rr-tabbar button").first().click();
    if (area) await page.locator(`[data-area="${area}"]`).click();
  };
  const account = async () => { if (phone) await page.locator(".rr-me").click(); };
  await shot("home"); await wide("rep home");
  // Modules link into the Field Manual, and the manual answers with a module.
  await section("First week", "modules");
  await shot("modules"); await wide("modules");
  await page.getByRole("button", { name: /A2 The Three Tens/ }).click();
  await page.locator("#fm-A2.hit").waitFor({ timeout: 5000 });
  await page.fill("#askq", "he says his premiums will go up");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  if (!(await page.locator("#ask cite").first().textContent()).includes("module 4.2")) fail("the manual answer has no module");
  await shot("manual"); await wide("field manual");
  if (await page.getByText("Belfort").count()) fail("an author is named on the Field Manual page");
  // Area prep: read the street, pick an opener, see why it fits.
  await section("Area prep", "prep");
  if (!(await page.locator("[data-briefing]").count())) fail("area prep has no spoken briefing");
  await page.locator(".rr-pick button").first().click();
  await page.locator(".rr-pick p .rr-tag").first().waitFor({ timeout: 5000 });
  await shot("prep"); await wide("area prep");
  // The leaderboard: sample reps, the rep's own row, levels and the field pass.
  await section("Leaderboard", "board");
  await page.locator("#ladder li.me").waitFor({ timeout: 5000 });
  if ((await page.locator("#board .rr-ring").count()) < 6) fail("the leaderboard has no progress rings");
  if (!(await page.locator("#fieldpass").count())) fail("the leaderboard has no field pass");
  if (!(await page.getByText("Sample figures").count())) fail("the leaderboard does not say its figures are samples");
  await shot("board"); await wide("leaderboard");
  // The owner can change the manual's wording and the training shows the new words.
  if (await page.getByRole("button", { name: "Update training", exact: true }).count()) fail("a rep can see the page that edits the training");
  await account(); await page.getByRole("radio", { name: "Owner view" }).click();
  await account(); await page.getByRole("button", { name: "Update training", exact: true }).click();
  await page.locator('[data-round="partner"]').fill(`${one[0]} Either works for the inspector.`);
  await page.getByRole("button", { name: "Publish", exact: true }).first().click();
  await page.getByText("Updated today by Sam").waitFor({ timeout: 5000 });
  await shot("content"); await wide("content");
  await account(); await page.getByRole("radio", { name: "Rep view" }).click();
  await section("Dashboard");
  if ((await page.locator("#areas button").count()) !== 6) fail("the dashboard does not show six training areas");
  await page.locator('[data-area="plays"]').click();
  await page.locator(`[data-scen="${scen}"]`).click();
  await shot("brief");
  if (!guided) await page.getByRole("radio", { name: /Level 2/ }).click();
  await page.getByRole("button", { name: "Go to the door" }).first().click();
  // The lead-up: step through the conversation so far, then the first objection arrives.
  if (await page.locator("#knock").count()) { await shot("arrive", false); await page.locator("#knock").click(); }
  await page.getByText("So far at this door").waitFor({ timeout: 10000 });
  await shot("leadup", false);
  // Some stages offer two ways to say the line. Take the first, then step on.
  while (await page.locator("#beat, #ways button").count()) { if (await page.locator("#ways button").count()) await page.locator("#ways button:not([disabled])").first().click(); else await page.locator("#beat").click(); }
  for (const [i, line] of lines.entries()) {
    if (guided) {
      // Guided level: tap the answer. No typing.
      await page.locator("#opts").waitFor({ timeout: 25000 });
      if (i === 1) await shot("guided", false);
      await page.locator("#opts button", { hasText: line }).click();
      continue;
    }
    await page.locator("#say:not([disabled])").waitFor({ timeout: 25000 });
    if (i === 0 && scen === "first-no" && w > 1000) {
      // Two answers she cannot follow: the options appear on their own, and they are a way out.
      for (const junk of ["um, well, you know", "the thing is, right"]) { await page.fill("#say", junk); await page.getByRole("button", { name: "Say it" }).click(); await page.locator("#say:not([disabled])").waitFor({ timeout: 25000 }); }
      await page.locator("#opts").waitFor({ timeout: 10000 });
      await shot("stuck", false);
    }
    if (i === 1) await shot("door", false);
    await page.fill("#say", line);
    await page.getByRole("button", { name: "Say it" }).click();
  }
  await page.locator("#coach").waitFor({ timeout: 30000 });
  const title = (await page.locator("h1").textContent()).trim();
  if (title !== want) fail(`${w} ${scen} ended with "${title}", wanted "${want}"`);
  if (!(await page.getByText("You said:").count())) fail("the sign-off shows none of the rep's words");
  // On a phone the full conversation sits behind one tap.
  if (await page.locator('.rr-signpage .rr-fold[aria-expanded="false"]').count()) await page.locator(".rr-signpage .rr-fold").click();
  if (scen === "first-no" && !(await page.getByText("Updated wording").count())) fail("the edited wording does not show on the sign-off");
  await shot(`signoff-${scen}`); await wide("sign-off");
  if (want === "Not yet") {
    // Say the lost moment again, then check the result changed.
    await page.getByRole("button", { name: "Say it again" }).first().click();
    await page.locator("#say:not([disabled])").waitFor({ timeout: 25000 });
    await page.fill("#say", "No worries. Thanks for your time.");
    await page.getByRole("button", { name: "Say it" }).click();
    await page.locator("#coach").waitFor({ timeout: 30000 });
    if ((await page.locator("h1").textContent()).trim() !== "Signed off") fail("saying the moment again did not sign it off");
  }
  // The owner sees the same session, with the rep's words.
  await page.getByRole("button", { name: "Back to the dashboard" }).first().click();
  if (scen === "dont-answer") {
    // Read the rules, sign the declaration, then check the browser's back button returns to the dashboard.
    await section("The rules", "rules");
    for (const b of await page.locator(".rr-tick").all()) await b.click();
    await page.fill("#sign", "Sam");
    await page.getByRole("button", { name: "Sign", exact: true }).click();
    await page.locator(".rr-signed").waitFor({ timeout: 5000 });
    await shot("rules"); await wide("compliance");
    await page.goBack();
    await page.locator('[data-area="rules"]').waitFor({ timeout: 5000 });
  }
  await shot("home-after");
  await account(); await page.getByRole("radio", { name: "Owner view" }).click();
  await page.getByText("Live from this session").waitFor({ timeout: 10000 });
  if (!(await page.getByText("Rep said:").count())) fail("the owner view shows none of the rep's words");
  await shot("owner"); await wide("owner");
  // The local test server has no AI endpoint. The app falls back to the scripted matcher, which is what these runs test.
  const real = errors.filter((e) => !/api\/turn|status of 404/.test(e));
  if (real.length) fail(`${w} errors: ${real.join(" | ")}`);
  console.log("ok", scen, want, `${w}x${h}`);
  await page.close();
}
const ask = "I hear what you're saying. Let me ask you: does what we do actually make sense to you? Do you like the idea?";
await run(390, 844, "first-no", [ask, one[0], one[1], one[2]], "Signed off", true, true);
await run(1440, 900, "first-no", [ask, one[0], one[1], one[2]], "Signed off", true);
await run(1440, 900, "genuine-no", [two[0], two[1], two[2], "Would you be against a second look anyway?"], "Not yet", true);
await run(390, 844, "genuine-no", [two[0], two[1], two[2], "Thanks for your time. Have a good day."], "Signed off", false);
await run(1440, 900, "dont-answer", three, "Signed off", true);
await run(390, 844, "dont-answer", three, "Signed off", true);
await browser.close();
server?.kill();
console.log(process.exitCode ? "E2E FAILED" : "E2E PASSED");
