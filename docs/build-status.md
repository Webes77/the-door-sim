# Build status

Updated at the end of every session.

## Done

1. 12 November 2026, James asked: wrote `CLAUDE.md` (golden rule, ownership, build rules, keys, writing rules, session discipline) from the brief and the framework.
2. 12 November 2026, James asked: wrote `docs/plan.md`: engine actions and hidden state, content pack layout, turn pipeline with a latency budget, recorded lines per persona, strong-rep line source map from the Rebuild Relief field manual, build order mapped to the definition of done.
3. 12 November 2026: read `RebuildRelief_FieldManual.md` from Drive (sections A, B and C headings; section B in full). Found manual lines that conflict with the brief's compliance list. Listed in `docs/plan.md` section 5, held back from the app.

4. 12 November 2026, James decided: GIG is the proof of concept. Rebuild Relief is paused. Read GIG's "First 4 Weeks Training Manual" (all 54 pages) and logo. Added the GIG direction to the top of `docs/plan.md` and updated `CLAUDE.md`.

5. 12 November 2026, James decided the art direction: stylised 3D game characters that move. Built a motion mock-up with one animated donor (six reactions), the debrief impulse curve and the reset beat. Details and Higgsfield job ids are in `docs/plan.md`.

6. 12 November 2026, James said keep going. Built the first playable version for GIG:
   - App shell: Vite, React, TypeScript. Phone first. GIG logo and colours.
   - Dashboard, Onboarding placeholder, Sales skills (eleven systems from the manual, each with Taught, Understood, Applied badges), campaign brief, the practice door, the debrief and the reset beat between doors.
   - Rules engine (`src/engine/`): impulse with the Attention Line and Buying Line, the five stages, KISS vs KILL, closes and closing methods, two objections with the five-step deflect, the genuine no, sign-up details, one seeded interruption, the evidence rule for compliments, critical errors, rubric, turning point.
   - GIG content pack (`src/content/clients/gig/`): placeholder charity, one donor with three variants, 38 rep actions with keyword lists, rubric with manual page references, 22 quotes from the manual for the debrief.
   - Donor: nine reactions as animation clips (`public/art/gig/donor1/`). The engine picks the reaction.
   - The rep can type, tap an example line, or speak (browser speech recognition, where the browser has it).
   - Tests: 17 engine and pack tests (`npm test`). Headless playthroughs of a good door and a poor door (`npm run e2e`).
   - `docs/engine.md` and `docs/ai-layer.md` written.

7. 15 November 2026, James said the door did not feel real: no walk to the door, no script, not enough of the manual. Changed:
   - The approach: a street view, a walk up the path, the closed door, "what you notice", a knock sound, then the door opens. New clips `walk.mp4` and `opening.mp4`.
   - Every system in the manual is now a lesson in the manual's own words (`lessons.json`, 18 lessons, p8 to p47): what it is, why it matters, weak and strong examples, what to avoid, focus points, remember, daily target, try this today, and the Taught, Understood, Applied sign-off. Obvious typos in the manual were corrected. The KPI page and the figures on the Impulse Curve are left out, as agreed.
   - Stage practice: each of the five stages can be practised on its own at the door. The engine plays the earlier stages first so the donor is in the right place. Introduction starts with the walk-up.
   - A "Keys" button at the door shows the daily target, strong example, what to avoid and the remember line for the stage the rep is in.
   - The pitch script: example lines for each stage for the placeholder charity.
   - Dashboard now leads with "Week 1: Learn the pitch before hitting the field" and the five stages.
   - Voice: six Australian-accent samples made for James to choose from (https://claude.ai/artifact/PSF9jKwZqwM5mUm9na1GaH). The app can play recorded donor lines from `public/voice/gig/donor1/manifest.json`. The manifest is empty until a voice is chosen.
   - Tests: 22 engine and pack tests. Headless playthroughs now include the walk-up, the Introduction practice, the Close practice and the lesson pages.

8. 15 November 2026, James asked for Australian voices and said Isla, Imogen and Nora all sound good. Done:
   - Donor 1 now speaks. All 109 of her lines are recorded in the Imogen voice (`public/voice/gig/donor1/`, 2.1 MB). Isla and Nora are kept for the next two donors.
   - Each recording was trimmed and levelled so the lines start promptly and sit at the same volume.
   - Playback was rebuilt for phones: sound is unlocked by the rep's own taps, the recordings are fetched when the door opens, and two lines in one turn play one after the other.
   - A "Voice on / off" chip at the door. Captions always show.
   - Tests: 24 engine and pack tests, including one that fails if any donor line has no recording. The headless playthrough now checks that the recorded voice plays.
   - Cost: about 34 Higgsfield credits for the 109 lines (0.23 or 0.46 a line). Account balance afterwards: 272.7 credits.

9. 15 November 2026, James said the door gave only one line to choose and needed bad choices ("What would you say?"). Done:
   - At every step of the pitch the rep is offered three lines in a mixed order: one strong, up to two weak. The donor reacts to whichever they pick.
   - 31 weak lines, built from the manual's own weak examples and "what to avoid" lists and reworded for the placeholder charity. Each is tied to the manual wording and page it shows.
   - The debrief shows the manual's words beside any weak line the rep tapped.
   - Engine: a `slip` kind for weak habits the pack names (general talk, a list of programs, a tentative ask, celebrating early). Nothing lands on a KILL turn. A too-early ask costs more (16, was 8). A rep who jumps ahead is brought back to the step they skipped.
   - Tests: 34 engine and pack tests. Every weak line is checked to cost what it should. Picking the strong line every time signs her up on 24 different doors.

10. 15 November 2026, James asked whether Magnum branding would be better. Done:
   - The app shell is now Magnum AI branded by default, in the Magnum AI house style, with the delivered mark from the design system. GIG is still named as the source of the training content.
   - The brand is one build setting. `VITE_BRAND=gig` brings the GIG Academy look back.
   - The house style checker flags one line in `src/brand-magnum.css`: the rule that removes rounded corners and shadows. That is a false positive.

11. 15 November 2026, James said the wording of the rep's lines was terrible and gave the introduction the way it is really said. Done:
   - The whole rep script is rewritten in plain door language. The introduction is James's own wording: "Hello, how are you?", then name, "here on behalf of", "the reason I'm in your area today is that we're just raising some awareness", "have you, like many other people, heard of them before?".
   - No bottlebrush. The strong lines carry no compliment. The scene now shows "A tidy front garden." A rep can still choose to give a genuine compliment, and a fake one is still a critical error (manual p39).
   - Every line was read as a conversation against the donor's replies, so her answer fits the question she was asked.
   - Objection lines now come in pairs, one pair for each objection, so the rep does not repeat the same line twice.
   - The donor no longer laughs at small talk. She laughs only at a genuine compliment.
   - Her starting impulse is 30 (was 28) so her first reaction to the problem is interest.
   - The weak lines were rewritten to match. 35 weak lines.

12. 17 November 2026, James changed direction: park the GIG door, build "First shift" for The Intro and Broadbent Risk. Done on branch `claude/first-shift`:
   - Read the six Intro Agent Hub pages in full. Wrote `docs/first-shift-plan.md`.
   - New call engine (`src/engine/shift/`): the dialler connects a call, the learner taps one of three lines, the call ends, the learner wraps it with a code from the real list, then a debrief. Pure reducer, same golden rule.
   - New content pack (`src/content/clients/the-intro-broadbent/`): 10 rules quoted from the sources with document and section, the 14 wrap codes from SOP 2.2, and the first two calls. Call 1: "what cover should I be on, and what would it cost?" and "can they ring me Tuesday at 3?", wrapped as Lead Submitted. Call 2: "where did you get my details?" and "don't call me again", wrapped as DNC.
   - A missed DNC is a critical error. It is listed on its own and forces the shift to "Needs work".
   - Debrief order: the learner's own read, the shift call by call, critical errors, results in bands, each moment with the exact rule and its section, then the wrap codes.
   - Client names live in `client.json`, so a version with the names swapped is a settings change.
   - Only the chosen pack is loaded in a build, so GIG's content does not ship in this one.
   - Review pack for Hayden or Joelinda: `docs/review/first-shift-review-pack.md` and `.docx`, 60 items, tick column, changes column, sign-off block. Built by `scripts/review_pack.py`.
   - Tests: 16 new engine and pack tests (50 in all). One fails the build if the right line stands out by length. Headless playthroughs at 390x844 and 820x1180: a clean shift, a missed DNC, a weak shift.

13. 29 November 2026, James asked for a small Rebuild Relief mockup to show Rhys, the owner: onboarding and sales technique, not the door. Done on branch `claude/rebuild-day-one`:
   - "Week one": a Rebuild-branded home screen with five days. Day one is built. Days two to five are shown and locked.
   - Day one teaches The Three Pillars (Field Manual A1) in three steps: see it (the manual's words), spot it (three reps, pick the pillar, with the manual's line shown after each pick), use it (three situations from a new rep's first week), then a debrief that quotes the manual for every answer.
   - A trainer view: who has finished day one and where each person slipped. Example data, plus the learner's own result.
   - Rebuild's look from the brand details James supplied, and the supplied logo.
   - A small pure lesson engine (`src/engine/lesson/`). Content in `src/content/clients/rebuild-relief/`, all marked `review: pending`.
   - Tests: 6 new (56 in all). Headless playthrough at phone and tablet size (`npm run e2e:rebuild`, on a build made with `VITE_PACK=rebuild-relief`).

14. 30 November 2026, James said the quiz would not wow anyone and was not Rebuild's language. He supplied the Rebuild Ready field week content. Rebuilt on `claude/rebuild-day-one`:
   - The quiz and the Three Pillars lesson are gone. The mockup is now a spoken role play from Rebuild Ready day four, "Handling the first objection" (modules 4.1 and 4.2).
   - The rep talks to an animated homeowner at the door. She raises three objections (more time, no need, cost), answers back in a recorded Australian voice, and reacts to what was said.
   - The engine reads the rep's words for the four steps, the three closes, the case manager hand-off and the manual's "what to avoid" wording.
   - The sign-off is the manual's end of day four checklist: each item shown, not yet or not tested, with the rep's own words as the evidence, then what the trainer sees.
   - The home screen is the Rebuild Ready field week: five days with each day's "Before you move on" check, in the manual's words.
   - 17 homeowner lines recorded (about 5 Higgsfield credits). The homeowner is the existing character as a stand-in.
   - Tests: 59 in all. Headless playthrough at phone and tablet size.

15. 30 November 2026, James said there was no homepage, the demo had to push further and he did not like the imagery. He then rejected photo-style pictures and chose a graphic novel look (ink line, flat colour, Rebuild's navy, teal and off-white). Rebuilt on `claude/rebuild-day-one`:
    - A full make-believe product: landing page, login (any name, Rep or Owner), rep dashboard, the role play, sign-off with a coach note, owner dashboard. Works at phone and laptop width.
    - Imagery: two illustrated homeowners with six drawings each (open, unsure, folded arms, sceptical, leaning in, warm) in `public/art/rebuild/homeowner1/` and `homeowner2/`, and a landing picture `public/art/rebuild/hero.jpg`. Reactions are cross-faded stills, not video. The stand-in video clips are gone.
    - A second role play, "The genuine no": a card, no time, not interested, then a real no. Asking again after the real no loses it. Thanking him and leaving shows "Left every genuine no on good terms". Male Australian voice (Higgsfield preset "Callan"), 19 lines in `public/voice/rebuild/homeowner2/`.
    - `roleplay.json` now holds `scenarios` (one per homeowner) and `coach` (the coach note's sentences). New pack files: `manual.json` (32 short quotes with their module, for "Ask the manual"), `nonnegotiables.json` (the 12 sign-off items), `sample.json` (owner dashboard sample data, reps shown as "Rep A" to "Rep E").
    - Engine: `retry` (say one lost moment again, the rest keeps its result), `coachNote` (built from engine facts and pack sentences only), a `genuine` round, and the acknowledgement check now covers only objections whose response in the manual opens with an acknowledgement.
    - The sign-off shows what each line was heard as. The owner dashboard shows the logged-in session's own sign-off and words above the sample intake.
    - "Ask the manual" answers only from `manual.json`. No match gives "The manual does not cover that. Ask your trainer."
    - 65 tests pass. `npm run e2e:rebuild` plays both role plays at 390 and 1440 wide, the say-it-again path and the owner view.

16. 30 November 2026, James said he could not get back to the dashboard, wanted the design to look a lot better with a "where you are at" dashboard and mock modules, and asked for something on onboarding compliance. Done on `claude/rebuild-day-one`:
    - Navigation: the browser's back button now walks back through the screens. Every inner screen has a Dashboard button, the logo goes to the dashboard, the login page goes back to the start, and the top bar switches between Rep view and Owner view without logging out.
    - Rep dashboard rebuilt: a week track across the five days, four "where you are at" figures (live for day four), three picture cards for what is open today, and all 11 field week modules grouped by day with their own illustrations. Days one to three show as signed off (sample), day four is live, day five is locked. Modules without a role play say they are mock.
    - Onboarding compliance (`compliance.json`): ten rules, each a word-for-word quote with its module. The rep marks each one read, signs a declaration by typing their name, then does a spoken check, "The questions you don't answer": fees and the claim (pass to the inspector, 5.1), an amount (pass to the case manager, 4.2), names and addresses (2.2). New wording to avoid: explaining fees, promising an outcome or an amount, naming a customer or address.
    - Owner dashboard: a compliance register (declaration, spoken check, wording caught) with this session's row on top of the sample rows.
    - Four more illustrations (`day2.jpg`, `day3.jpg`, `day5.jpg`, `line.jpg`) and nine more recorded lines for homeowner one.
    - 68 tests pass. `npm run e2e:rebuild` now makes six runs, including the compliance pages and the back button.

17. 30 November 2026, James asked for a design round: he did not like the font, did not want a woman at a door as the front cover of a claims management business, found the dashboard busy, wanted a link to the Rebuild Relief Field Manual, and wanted more teaching depth (the psychology behind each response, and responses as several moves, not one block). Done on `claude/rebuild-day-one`:
    - Type: one family, Plus Jakarta Sans (Rebuild's own body font), sentence case. The condensed uppercase display font is gone. Lighter borders, more space.
    - Front imagery is the storm street and the roof inspector. The homeowners appear only on the role play cards and at the door.
    - Navigation: Dashboard, Modules, Compliance, Field Manual. The dashboard is now a welcome, one progress panel, the week track, what is open today and a compliance strip. Modules and the non-negotiables sheet moved to the Modules page.
    - Field Manual page (`fieldmanual.json`): all 61 section ids, titles and opening lines from `RebuildRelief_FieldManual.md`, with author names removed from titles. Modules link to their sections (from the "Field Manual:" lines in Rebuild Ready). Section bodies are not in the mockup, because several contain lines held back in `docs/plan.md`.
    - Teaching layer: each role play brief has "Understand it first" (five Field Manual quotes). Each objection on the sign-off shows what is really going on, the manual's response part by part, and why it works, each with its source. The help at the door shows the response part by part with the manual's other wordings.
    - Compliance rules show "Never say" and "Say" where the manual gives the words.
    - 68 tests pass, six headless runs pass.

18. 30 November 2026, James said the design round looked great, said to push it, and asked for the design overhaul to carry on. Done on `claude/rebuild-day-one`:
    - Pushed item 17 (James approved pushing the Field Manual index to the private repo).
    - Login picture is now a roof inspector seen from behind, chalking hail dents above a storm-hit suburb (`public/art/rebuild/roof.jpg`). No face on the front of the product.
    - Landing page has a "What is inside" section: role plays, sign-off with evidence, onboarding compliance, the owner's view.
    - Phone top bar fits on one row above the navigation.
    - Six headless runs pass.

19. 30 November 2026, James said the owner view felt sterile and asked for people progress charts, and for "Welcome back" to use a person's name. Done on `claude/rebuild-day-one`:
    - A rep who logs in without typing a name is "Alex" (`client.json` `demoRep`), a fictional placeholder.
    - Owner view: a progress chart with one row per person across the 11 modules (signed off, open now, locked), a column chart of people signed off by day, and a dot chart of day four role play tries. The logged-in rep is a live row. The other rows are worked out from the sample data. The intake table is replaced by the progress chart.
    - Chart colours are Rebuild's teal, navy and grey with a legend and number labels. The dataviz colour check passes on separation and flags navy as a dark neutral, which is accepted because the palette is the client's.
    - 68 tests and six headless runs pass.

20. 30 November 2026, James asked for a walkthrough deck to show Rhys alongside the prototype. Done:
    - A ten-slide deck in the Magnum AI design system, with screenshots of the prototype: https://claude.ai/artifact/U4kqmBjuvempm9UiLpRcmr. It is not in the repo. It covers what the prototype is, the six steps, the route through the demo, and what is real and what is not. No prices or scope.
    - Nothing was added to the prototype in this round.

21. 30 November 2026, James said the deck has to sell: Rhys did not ask for this, so lead with the problem, and write it for someone with ADHD. He also asked again for a push on the prototype. Done:
    - Deck rebuilt (same link): the problem first, then one idea per slide with one sentence and one screenshot, then the demo route and "If you like it, I quote it". No prices.
    - Prototype: a Content page. Each objection's response from the manual sits in an editable box with "Publish to reps". An edit shows straight away in the door help, the sign-off teaching and the brief, tagged "Updated wording". It lasts for the session and matching still follows the original wording; the page says so.
    - The default rep name is now Sam, so it no longer shares an initial with Rep A.
    - 68 tests and six headless runs pass, including the content edit.

22. 30 November 2026, James said the Content page made no sense: a rep would never edit the script, and the wording was unclear. Fixed: the page is now "Update training", shown in Owner view only, with plain copy ("When a script line changes, change it here once"). The deck's slide 8 uses the new screenshot and wording. Six headless runs pass, including a check that a rep cannot see the page.

23. 30 November 2026, James said the "Go to the door" button was not obvious. It is now a large teal button at the top of every role play brief, under the heading, and full width at the bottom of the page.

24. 30 November 2026, James said the role play had no context: it went straight to the objection with the homeowner looking odd, and it was thin on how to approach it. Done on `claude/rebuild-day-one`:
    - A lead-up at the door (`leadup` in each scenario): the conversation so far, one beat at a time. The rep's lines are the manual's own (introduction 1.2, ownership 2.1, presenting 3.1, the close 3.2) with the module shown. The homeowner's short replies are drafts, text only, no recording. She starts relaxed and shifts when the objection lands. "Skip to the objection" jumps past it. A retry skips it.
    - A "Your move" guide during each objection: the four steps light up as the rep uses them.
    - 68 tests and six headless runs pass.

25. 30 November 2026, James agreed the homeowner should be heard all the way through. Recorded the seven lead-up replies (four for homeowner one, three for homeowner two) and they now play on each beat. A test checks every lead-up line has a recording.

26. 30 November and 1 December 2026, James demonstrated it to someone and it kept saying "Sorry, what do you mean?", with no way out and answer suggestions that did not fit. He asked for levels from new to advanced with multiple choice, an out, and for it not to need exact words. Done on `claude/rebuild-day-one`:
    - Three levels, chosen on the brief: Guided (three answers to tap at every step), Prompted (say it, with the step guide and the manual's words), On your own (no prompts). Guided is the default.
    - Each objection has its own answers in the pack (`options`): the manual's response and two things the manual rules out for that objection. The first objection is two steps, so a guided rep asks the question before closing. A test checks every wrong answer is one the engine catches and that a guided rep who picks well is signed off.
    - Ways out: after two misses in a row the answers appear on their own; "Skip this one" and "End here and see my sign-off" are always there; saying thanks or goodbye ends the conversation.
    - After one miss a nudge names the next step the rep has not used, with the manual's words for it.
    - Keyword lists widened to many natural phrasings. A test plays the first role play without the manual's exact words.
    - 73 tests and six headless runs pass.

27. 1 December 2026, James asked for a hosted mockup so he can demonstrate the AI part to Rhys. Done on `claude/rebuild-day-one`:
    - `netlify/functions/turn.mts` (`/api/turn`): the classifier. It takes the rep's words, and returns only ids the pack allows for that role play. Model from `CLAUDE_MODEL` (default `claude-haiku-5-5`), effort from `CLAUDE_EFFORT` (default `low`), 5.5 second timeout, no retries. A refusal, a cut-off reply or any error returns a failure and the app falls back to keyword matching. One `ai_usage` line is logged per call. With no key it answers 503 and the app carries on with keywords.
    - `src/ui/rebuild/ai.ts` and `Roleplay.tsx`: spoken or typed answers go to the classifier first (7 second limit in the browser). Tapped answers never call it. An "AI listening" badge shows once a call has worked.
    - `netlify/edge-functions/gate.ts`: password gate in front of the whole site, functions included. It answers 503 until both `SITE_PASSWORD` and `GATE_SECRET` are set, so nothing is open before then.
    - `scripts/prune-dist.mjs` runs at the end of `npm run build` and removes every other client's art and voice from the build.
    - Netlify project `rebuild-ready-prototype` (team `james-5pmc438`, site id `97a39cd5-4897-4e93-973f-d1e831214d9a`), `https://rebuild-ready-prototype.netlify.app`. `VITE_PACK=rebuild-relief` is set on the site. First deploy is live with one function and one edge function. Deployed by upload, not linked to the repo, so each change needs a new deploy.
    - Not checked: the live site itself. The build sandbox cannot reach `netlify.app`, so the gate, the classifier and the microphone have not been tried on the real URL. James needs to try them once the three values below are set.

28. 1 December 2026, James set the three values in Netlify and tried the live site. It works behind the password with the AI on. He then asked for these, all done on `claude/rebuild-day-one` and redeployed:
    - The door no longer starts talking at once. Each lead-up line waits a moment, types out, pauses, and then the homeowner answers. The close runs straight into the objection.
    - Lead-up wording. James called the manual's lines poor on screen. The introduction and the presentation are now Rhys's own words from the team call on 1 December 2026 (Fireflies), with filler removed. The close is Field Manual B8. The ownership question is still module 2.1. All marked `review: pending`. The presentation uses only step one of Rhys's pitch: his steps two to four explain the claim, the referral fee and the excess, which the must-not-use list keeps out.
    - On a computer the conversation sits at the top of the panel, not the bottom.
    - One slip in technique no longer closes the door. The homeowner repeats the objection and a note names the slip with the manual's response. A second slip, two at once, or anything marked `hard` in the pack (fees, outcomes, names, false urgency, leaving) closes it.
    - A closed door stops the conversation. A card shows what closed it and the manual's response, with "Try this objection again", "Next objection" and "See my sign-off". The next objection never follows on in the same breath.
    - Objections are shown by kind (more time, no need, cost, from module 4.2): a tag beside each objection at the door, the three kinds on the briefing page, and "Practise this one" for each objection on its own.
    - The classifier is given a plain definition of each move (`gloss` in the pack) and told to count loose wording.
    - 74 tests and six headless runs pass.

29. 1 December 2026, James said the pitch and the objection content were too thin to hold a client's interest, and that an objection has more than one way through. Done on `claude/rebuild-day-one` and redeployed:
    - The lead-up is now Rhys's pitch from the 1 December team call, in six beats: opening, ownership, the hailstone question, the problem and the solar question, how we help, the close. "How we help" stops after step two (the claim lodged on the homeowner's behalf, which module 2.1 also says) and ends on Field Manual B5's "last screw" line. His referral fee and excess lines stay out.
    - Three more moves from the Field Manual, each with its own recorded reply: a label (A16), a calibrated question (A16, B17) and a demand line (B17). More phrasings count as an acknowledgement, the question and a no-oriented close (B11, B13, B15).
    - Each objection lists "Other ways the Field Manual gives you", word for word with section ids, in the briefing, the help panel and the sign-off. Guided reps get a second working answer on five objections.
    - Ten new recordings (five per homeowner). 76 tests and six headless runs pass.
    - Left out on purpose: every line on the held-back list in `docs/plan.md` section 5, including the premium rebuttal, the "five to seven years" lines and the insurer comparisons.

30. 1 December 2026, James said the pitch still read as style over substance: the hailstone line made no sense without the booklet, there was no rapport, "setting time aside" did not fit the partner objection, and every stage should offer a few ways to say it inside the framework. He asked for every script in the Field Manual to be read first. Read: B1 to B8, B11 to B15, B17 to B19, B23, A9, A16, A18, A20. Done on `claude/rebuild-day-one` and redeployed:
    - The lead-up is a ten-beat door conversation in the framework's order (introduction, qualification, presentation, close), with a strip showing the stage. It opens with the introduction agreed on 3 November plus "How has your day been?", then the pre-emptive strike (B2), why you are here and the hailstone question (Rhys), two qualifying questions (B3), the problem and how we help (Rhys, B5), "would you want to know" (B6) and the close (B8).
    - Eight of the ten beats offer two ways to say the line, each cited. The homeowner's answer is the same either way.
    - Each beat shows why the line is there, quoted from the Field Manual, and the last two exchanges stay on screen so it reads as a conversation.
    - Guided answers were refitted to each objection. The partner objection now uses the Field Manual's question (A20) or a label (A16). Guided reps get four answers at every step: two that work and two the manual rules out.
    - After each answer a line names the moves the rep just made.
    - A re-close is now compared with the first request, as module 4.1 words it, not with the close used on the objection before.
    - Eight more recordings. 76 tests and six headless runs pass.

31. 1 December 2026, James said the opener has to come from the intel: when the storm was, how worked the street is, and what is true nearby. Reps move between new and old storm areas and need a wide range of introductions, as advanced prep. Done on `claude/rebuild-day-one` and redeployed:
    - Every door has a street intel card (storm, street, nearby), shown on the briefing and through the introduction. The weatherboard door is a two-week-old storm on a fresh street with a real inspection around the corner. The brick door is a seven-month-old storm on a heavily worked street.
    - In the introduction the rep picks the line that fits the intel. A line that does not fit is struck out with the reason, quoted from the manual or from Rhys (for example the pre-emptive strike on a street nobody has knocked, or "were you home at the time" on a seven-month-old storm).
    - New page, "Area prep: read the street" (`src/ui/rebuild/Prep.tsx`, `areas.json`): six made-up areas, four openers each, at least one that fits and two that do not, each with a cited reason. In the nav and on the rep dashboard. Text only, no voice.
    - One more recording. 78 tests and six headless runs pass.

32. 1 December 2026, James noticed the microphone was missing, asked for the call with Travis and Eric to be reviewed, and asked for each area to have a case study read out. Done on `claude/rebuild-day-one` and redeployed:
    - The microphone and the typing box now show at every level. They had been hidden at Level 1 (Guided), which is the default. Guided reps get the answers and can also say it themselves.
    - Each of the area prep cases opens with a spoken case study (narrator voice "Archie", nine recordings in `public/voice/rebuild/brief/`), with the words on screen. The two homeowner doors have one on the briefing page. The towns are examples and the screen says so.
    - A seventh area from the call with Travis and Eric: a fresh storm, four or five companies through, and a community page post warning about door knockers. The fitting opener is James's own line from that call.
    - From the call (read in full): Eric asked whether "not first on the scene" and social media negativity are covered. Travis said the tool would be very valuable in a new rep's first week in the office, before the field. Rhys is to see it on next week's call and approve the build, which James would bill in hours. James raised leaderboards and a pass that must be completed before a rep goes into the field. A new general manager starts on 14 December.
    - 78 tests and six headless runs pass.

33. 1 December 2026, James asked for the items from the call to be added: leaderboard mockups, levels, and a champion or records placeholder (engagements signed, revenue). Done on `claude/rebuild-day-one` and redeployed:
    - New page, "Leaderboard" (`src/ui/rebuild/Board.tsx`, `board.json`): champion of the month, this week's board with the rep's own live row, best week ever, field records, champions. All sample figures, labelled on screen, reps as Rep A to Rep E. The revenue record shows "From your figures": no dollar figure is invented.
    - Three rep levels, Crawl, Walk and Run, in Travis's words from the call. They are worked out from what the rep has signed off and at which help level.
    - Field pass: four items that must be complete before a rep's first day out (declaration, spoken compliance check, every objection role play at Level 3, area prep). On the dashboard and the leaderboard. It tracks the session live.
    - "Stay or move?" on the area prep page: three situations on James's rule of counting before leaving an area, with his words from the call as the reasons.
    - The top bar uses the full width on a computer so seven sections fit.
    - 79 tests and six headless runs pass.

34. 1 December 2026, James said the leaderboard had the wrong measures and looked flat: a sales team cares about engagements signed and commission, not training counts, and the board should use rings, colour and what moves people. Rebuilt on `claude/rebuild-day-one` and redeployed:
    - The board is now ranked by engagements signed, with commission beside it. Training (levels and the field pass) sits at the bottom.
    - Dark stage with progress rings: the rep's own ring against a monthly target, a podium of three, a ladder with commission bars, records, and three "today" rings for Rhys's one lead, one inspection, one engagement a day.
    - What it plays on: the gap to the rep just above ("2 more to pass Rep E"), pace against the yearly figure, days left in the month, a run of days, and named records with the distance to each.
    - One accent colour added for first place and records: gold `#F2B544`. It is outside Rebuild's navy, teal and off-white. James to confirm.
    - Every figure is a sample and the page says so. Commission amounts are invented placeholders; the yearly $150K is Rhys's own figure from the team call. The test that keeps dollar figures out of the pack now exempts the leaderboard only.
    - 79 tests and six headless runs pass.

35. 2 December 2026, before sending the link to Rhys, James could not find the spoken briefings and said the brief and the intel are the main part of the presentation and must make complete sense. Done on `claude/rebuild-day-one` and redeployed:
    - The briefings are up front: "Today's briefing" with a play button at the top of the rep dashboard, a briefing at the top of each role play's page, and a "Before you knock" screen at the door that reads the briefing out before the conversation starts.
    - Six tiles on the dashboard, "Everything in the hub", so each section is one tap from the first screen.
    - Three contradictions fixed, with new recordings. The weatherboard homeowner no longer says the storm was mild after saying the hail was big. The brick homeowner no longer says nobody has looked at the roof before mentioning his brother-in-law. Gatton is six months old everywhere.
    - A test now checks that each door's intel, lead-up and objections tell the same story.
    - 80 tests and six headless runs pass.

36. 2 December 2026, James said the area prep page was sterile, the audio was not obvious, the street intel was hard to read, and the front page name narrowed the product to the field week. Done on `claude/rebuild-day-one` and redeployed:
    - Seven illustrated street scenes, one per area, in the graphic novel style (`public/art/rebuild/areas/`). No homeowner portraits.
    - Area prep rebuilt: picture cards to choose an area, the scene beside the case study, and the openers as lettered cards.
    - The briefing player is now a large round button that pulses until pressed, with a moving level indicator, a progress bar and the running time. It tries to play when an area opens. Used on the dashboard, the role play pages and at the door as well.
    - Street intel is a shared card with an icon for each line and larger, darker text. Used in area prep, on the role play pages and at the door.
    - The front page is now "Rep Hub": onboarding, the field week, area prep, the Field Manual and the leaderboard in one place. The field week is one programme inside it. The name is a working choice for James to confirm.
    - 80 tests and six headless runs pass.

37. 2 December 2026, James asked for the front page to be called the Rebuild Relief Training Hub, for much fuller briefings, and for the dashboard to read logically: it said "Continue: The first no" and then briefed a different area. Done on `claude/rebuild-day-one` and redeployed:
    - Front page: "Rebuild Relief Training Hub".
    - All nine briefings rewritten at about 90 to 100 words and re-recorded: where the rep is, when the storm was, who has been through, what to expect at the door, what not to say, how to open, and the job for the day.
    - The rep dashboard opens on today: "Today you're in Gatton", three steps (hear the briefing, practise the door, go and knock), the briefing player, the street intel and one button to the Gatton door. The field week progress moved lower down as its own section.
    - Each role play card shows its town and the age of the storm. The weatherboard door is Hatton Vale; the brick door is Gatton.
    - 80 tests and six headless runs pass.
    - `git push` was refused by the session's safety check on 2 December (flagged as possible sensitive content). Commits from 45985f2 on are local only until James approves the push.

38. 2 December 2026, James said "Today you're in Gatton" made the training read as a real roster, that the dashboard had become too heavy, and that reps respond to circular progress charts (he sent a reference dashboard). Done on `claude/rebuild-day-one` and redeployed:
    - Every briefing is framed as a practice case study. Each recording now opens with the words "Training case study", and the screens say "Case study" with numbered steps.
    - The dashboard is a dashboard again: a welcome, three status chips, a "Your progress" panel and six training areas with pictures. The case study and the doors moved off it.
    - Progress panel: four rings (role plays, area prep, compliance, field week) that fill as the rep signs things off, a bar chart of doors practised this week, and two figures with a trend (engagements signed, commission). The week and the figures are samples and say so.
    - New page, "Role plays": the three doors, each tagged as a case study with its town and storm age, and four numbered steps.
    - 80 tests and six headless runs pass.
    - Still not pushed: `git push` is refused by the session's safety check. Commits from 45985f2 on are local only until James approves.

39. 2 December 2026, James asked for a critique from someone using it before it is sent out. Two independent reviewers used the built app cold, with no knowledge of how it was made: a new rep on a phone, and the owner opening the link unasked. Their screenshots are in the session scratchpad. Fixed on `claude/rebuild-day-one` and redeployed:
    - Bugs: the role play showed the dashboard for a few seconds before the sign-off (the door now stays on screen until the result); area prep progress did not count or survive leaving the page (it is now kept by the app and counts each finished case study); the "What you just did" badges carried over to the next objection.
    - Rules: a slip earns no credit for anything else said in the same answer and is never quoted as proof on the sign-off. Handing over a card is a slip to coach, no longer an instant closed door. More phrasings count as asking about the roof.
    - Phone: the homeowner stays in view while answers show; the typing box is full width; the top bar wraps so every section is visible; a "Go to the door" bar stays at the bottom of the briefing page; tables scroll; the podium reads 1, 2, 3.
    - Dashboard: the sales figures came off it. It shows the rings, the week of practice and the field pass, so a new rep no longer sees engagements beside "Not cleared yet".
    - Consistency: the Hatton Vale intel and briefing now say Rebuild started there yesterday and no other company has been through, which matches the manual's "a few people on this street" line. Re-recorded.
    - Wording: sample labels sit above the figures; "Update training" says what actually changes in the mockup; several labels and citations tidied.
    - Not changed, for James to decide: sample commission figures on the leaderboard; whether "I'll come back when you're both home" should count as a slip; the long lead-up before the first objection; Field Manual sections that do not open.
    - 82 tests and six headless runs pass.

40. 2 December 2026, James pointed out that "one lead, one inspection, one engagement" does not belong in a practice briefing, and that the dashboard was too busy and too clever for young reps: "doors practised this week" made no sense, and nothing said what a role play or area prep is. Done on `claude/rebuild-day-one` and redeployed:
    - Six area briefings re-recorded to end on the job for the case study ("pick the opener that fits the street"). Rhys's daily target now appears only on the leaderboard.
    - The dashboard is a welcome, two chips (level and field pass) and six tiles. The bar chart, the ring row and the sales figures are gone. Each tile has a plain name, a line saying what it is in everyday words, and a small ring where there is something to finish.
    - Plain words throughout: "The rules" for compliance, "Your first week" for the field week, and the field pass reads "Tick all four and you are ready to go out and knock". The menu labels match the tiles.
    - The Role plays and Area prep pages each open by saying what they are.
    - 82 tests and six headless runs pass.

41. 2 December 2026, James asked to drop the password so Rhys gets straight in. The gate stays, because the site carries Rhys's brand and the AI endpoint runs on James's key, but it now takes a private link: opening the site with `?key=` set to the site password signs the visitor in and removes the key from the address, so there is nothing to type. Done in `netlify/edge-functions/gate.ts` on `claude/rebuild-day-one` and redeployed. The password itself is still only in Netlify. Not checked live from the build sandbox, which cannot reach the site.

42. 2 December 2026, James said the dashboard looked ugly on a phone, which is where reps will do most of their work. Done on `claude/rebuild-day-one` and redeployed: under 640px the menu is one row that scrolls sideways, the welcome is one line with two slim chips, and the six tiles sit two across with a short picture, the name, one line and the progress line. The first four tiles now show without scrolling on a phone. iPad and desktop are unchanged. 82 tests and six headless runs pass.

43. 2 December 2026, James said the two-across phone tiles were still crammed and the homeowner's head was cut off. Done on `claude/rebuild-day-one` and redeployed: on a phone each tile is now one full-width row with a square picture on the left (the homeowner shown whole) and the name, one line and the progress line on the right. 82 tests and six headless runs pass.

44. 2 December 2026, James asked what an outside app designer would change, then agreed to build it, noting reps work on phones and the owner view can stay a wider dashboard. An independent reviewer went through 13 phone screens cold and judged it "a shrunk website". Done on `claude/rebuild-day-one` and redeployed (phone width, under 640px, unless said):
    - A fixed bottom tab bar: Home, Role plays, Area prep, Leaderboard, Manual. The top bar is the logo and an account button; Rep view, Owner view, Update training and Log out sit in its sheet. The rules and the first week open from Home.
    - Home is rebuilt around one action: a greeting with the day of the week, a "Next up" picture card with a full-width "Start role play" button that opens the next unsigned role play, the field pass as four rings, then slim rows for every area.
    - Inner pages open with a short title only. The lead paragraph and the "How it works" box are hidden on a phone.
    - All sizes: the front page goes straight in with "See it as a rep" and "See it as the owner". The typed-name login is still there behind a link. On a phone the front page is one screen.
    - The demo rep opens partway through: three of seven area prep case studies are already done, so the rings are not all empty.
    - The headless runs were updated for the phone shell. 82 tests and six runs pass.
    - Still to do from the review: the role play briefing on one screen, a larger mic button and a simpler stage strip at the door, and collapsing the long lists (manual, first week, rules, leaderboard podium).

45. 2 December 2026, James asked to keep going on the phone review. Done on `claude/rebuild-day-one` and redeployed (phone width only):
    - The role play briefing page fits one screen: title, one line, three slim level buttons, "Go to the door", and the reading behind a "Read up first" link. The spoken briefing plays once, at the door, not on both screens.
    - The stage strip at the door is five thin bars with the current stage named underneath.
    - The first week shows one day at a time, picked from a Day 1 to 5 strip that opens on today.
    - The leaderboard podium is hidden on a phone because the ladder repeats it.
    - 82 tests and six headless runs pass.
    - Left from the review: the Field Manual and the rules are still long lists on a phone; the leaderboard still opens on its sample note and its three figures are tight; the owner view has no phone layout.

46. 2 December 2026, James asked for the rest of the phone review and for the desktop to work for senior people. Done on `claude/rebuild-day-one` and redeployed:
    - Owner view, all sizes: a new "In the field this month" row under the headline figures, with a ring per rep for engagements signed against the monthly target, commission under each, gold on first place, and a team total with a link to the leaderboard. Sample figures from `board.json`, labelled as sample.
    - Field Manual on a phone: the three section groups are folded rows that open on a tap, and each section is a one-line row. A link from a module still opens the right group and section.
    - The rules on a phone: tighter cards, and the "Say" and "Never" lines sit under their labels at full width.
    - Leaderboard on a phone: it opens on the ring and the rep's place; the sample note sits under the figures; the three figures fit in one row.
    - 82 tests and six headless runs pass.

47. 3 December 2026, James said the phone front cover felt off and asked how to get the whole thing checked by someone using it. Done on `claude/rebuild-day-one` and redeployed:
    - Phone front cover: the picture fills the screen, the logo sits at the top, the headline is stacked, one short line of copy, and the buttons sit at the bottom.
    - Two independent reviewers used the built app cold: a new rep on a phone and the owner on a desktop and an iPad. Their screenshots are in the session scratchpad (`rev-rep`, `rev-owner`).
    - Fixed from the rep's review: at the door the picture and the panel keep one height so nothing jumps; "Knock on the door" stays pinned in view; no answer looks pre-selected; the front page no longer scrolls into a blank strip; Home's "Doors" ring and its Role plays row count the same thing; the manual's opening lines are back on a phone, its search box fits and its suggestions slide in a row; headings stack on a phone; the back button says "Back"; the ladder bars have square ends.
    - Fixed from the owner's review: an owner looking through the rep screens sees them as the sample rep, never as a rep called "Owner"; the intake on the owner dashboard is now Rep F to Rep J, so it is plainly not the field team (Rep A to Rep E and the sample rep) on the leaderboard, and the two pages total the same 41 engagements; the field row is titled "Already in the field this month"; the two front-page buttons are the same height; role play cards sit three across on an iPad so faces are not cropped; the front page's "what is inside" tiles fill the row.
    - 82 tests and six headless runs pass.
    - Not changed, for James: a rep who taps only correct answers can still get "Not yet" because one checklist item (for example feel, felt, found) was never said; the sign-off page is very long on a phone; the leaderboard uses gold on the chase chip and records as well as first place; Field Manual sections and "Open module" do not open; a page reload returns to the front page; the owner dashboard has no per-rep "ready or blocked" line or click-through to a rep's words.

48. 3 December 2026, James said to follow the recommendations on the six open review points. Done on `claude/rebuild-day-one` and redeployed:
    - Pass rule (engine): a rep is signed off when every tested item is shown, or when every objection is won with no slip. On the second path only a "say this" item may be missing, and it becomes a coach note ("Next time, also show this"). Acknowledging first, asking again differently and leaving well are never waived. One new test; the old "skips the acknowledgement" test still fails that rep.
    - Owner dashboard: a "Rep by rep" list under the headline figures. Each rep is Ready, On track or Blocked, with what is in the way, their day, tries and caught lines. A rep who has played in this session gets a row that links to their words. Sample reps have no words to open, and none were invented.
    - Sign-off on a phone: the two buttons sit under the coach note, and the line-by-line conversation folds behind one tap. It opens by itself when there is a moment to say again.
    - Kept as they were, on James's say: the sales rings stay second on the owner dashboard; gold stays on the leaderboard's chase chip and records; Field Manual sections and "Open module" stay closed.
    - 83 tests and six headless runs pass.

49. 3 December 2026, James said the homeowner was no longer speaking on his phone, only typing, and that Rhys's name does not need to be on the citations. Done on `claude/rebuild-day-one` and redeployed:
    - Voice: every homeowner line still has a recording and the app still asked for it. The likely cause is the iPhone's ring/silent switch, which mutes Web Audio but not a media element (the briefings use a media element and kept playing). Recorded lines now play through a media element started from the first tap, with Web Audio as the fallback. This is in the shared `src/ui/sound.ts`, so it applies to every pack. Checked in a headless browser that the lines play through the element; not checked on an iPhone.
    - Citations that read "Rhys, team call, 1 December 2026" now read "Team call, 1 December 2026", and the three sentences that named him are reworded. No wording from the call itself changed.
    - 83 tests and six headless runs pass.

50. 3 December 2026, James confirmed the homeowner's voice works on his phone again, and asked for his own name to come off the citations too. "James Wheable, trainer, 1 December 2026" now reads "Trainer, 1 December 2026". Redeployed from `claude/rebuild-day-one`. 83 tests pass.

51. 3 December 2026, James said labels such as "Field Manual B2", "Module 1.2" and "Training introduction" under the lines mean nothing to a rep, and that every step needs lines that work and lines that do not, so a wrong pick stops the rep and makes them choose again. The purpose is learning that leads to more sales. Done on `claude/rebuild-day-one` and redeployed:
    - Source labels are off the practice screens: the lead-up choices, the "Why" line, the wrong-pick note and the area prep openers. They stay in the pack, and on the sign-off and the reading pages. This is James's decision and it narrows the "cite the section id" rule to the record, not the practice screens.
    - Every lead-up step in all three role plays now has at least one line that does not work (18 added, 22 in all). A wrong pick is struck out with "Not that one. Choose again." and a plain reason in the manual's own "what to avoid" words. The wrong lines are examples written for this mockup, marked `review: pending` with the rest of the lead-up.
    - 83 tests and six headless runs pass.

## Known issues

Rebuild Relief concept:

- Understanding is still keyword lists, now wider. A rep can still say something right in words no list holds. Real understanding of any wording is the AI classifier, which needs a Netlify site with `ANTHROPIC_API_KEY`.
- Speech is the phone browser's own recognition, and the rep's words are matched by keyword lists. Wording far from the manual's gets "Sorry, what do you mean?". The AI classifier needs `ANTHROPIC_API_KEY` in Netlify.
- The microphone does not work inside the private preview page. Typing does. It needs a real site to demo speaking.
- Only day four is built. Days one to three show as done and day five as to come: that is make-believe.
- The owner dashboard is sample data, labelled on screen. The coach note is scripted from engine facts, not written by AI yet.
- The part labels on each response (for example "Take the decision away", "Hand it on") are drafts written for the mockup. The words inside each part are the manual's.
- The manual has nothing on legal conduct rules such as unconscionable conduct. The compliance page says so. It needs Rebuild's own compliance material.
- The compliance declaration wording is a draft written for the mockup, labelled on screen. The ten rules are the manual's. Rebuild has no separate compliance document in what James supplied.
- The day five tile shows a paper form and a phone call. The manual says a web form. Redraw before a real build.
- James has not heard the second homeowner's voice ("Callan"). It may not sound Australian enough.
- The drawings do not move beyond a slow drift and a cross-fade between poses.

- The homeowner's lines are drafts. The rep-side wording is Rebuild Ready's own.
- Nothing is stored. The trainer line on the sign-off is from this one run.
- Private preview only.


First shift:

- Two of the four planned calls are built. Calls 3 and 4 are in the plan.
- Tap mode only. No voices yet and no speaking. Voices come after James has played it.
- Nothing has been reviewed by The Intro. Every screen says "Draft for compliance review".
- Which breaches are critical is a draft reading of the sources. See the questions in the review pack.
- The caller's words when someone says "don't call me again" are a draft. The sources give the rule but no set words.
- `public/` still holds the GIG art and voice files, so a Netlify deploy of this branch would publish them too. They need to move into per-pack folders that only ship with their pack. The private preview does not include them.
- The Intro Agent Hub pages loaded from this environment with no lock code. If they are meant to be private, they need a password gate.
- Not deployed. Private preview only.

GIG door (parked):


- Not deployed to Netlify. There is no Netlify site or password yet. A private preview copy is at https://claude.ai/artifact/SkuRsSfABmQ8gBRVDdwqi1 (built with `VITE_BASE=./`). The microphone does not work inside that preview.
- No AI yet. The rep's words are matched by keyword lists, so wording outside the lists gets "Sorry?". The AI classifier comes with the Anthropic key. Tapped choices always work.
- The weak lines are drafts. James and GIG's trainer have not reviewed them.
- The Magnum heading style colours one word per heading. Where a heading comes from data, the last word is coloured.
- The donor's voice has not been heard by the builder, which cannot hear audio. Lengths and volume were checked by measurement. James needs to listen for any line that sounds like a different person, has the wrong accent, or says a name badly (Nguyen, Petrakis). Those lines can be re-recorded one at a time.
- The door-opening clip has a moment where the door hardware looks wrong mid-swing. Check it by eye.
- The lessons, the manual quotes and the page references are GIG's training manual word for word. Under any branding, that content can only be shown to GIG until it is swapped for content James owns or GIG agrees.
- The lesson examples are the manual's own (Children's Hospital, Humane Society). The campaign lines are drafts for the placeholder charity.
- Speech recognition is the browser's own and has only been wired up, not tested on real phones.
- The donor's mouth does not move when she speaks. Moving between two reactions always passes back through the open pose, which takes about four seconds.
- The charity is a placeholder and the conduct rules are placeholders. The only critical errors so far come from the sales manual: a fake compliment (p39) and asking again after a genuine no (p28).
- One coaching moment has no line in the manual: talking over an interruption.
- Reply latency is logged to the browser console only (`latency_ms` for the caption, `voice_latency_ms` for her first sound). With no AI in the loop it is the 650 ms caption beat plus a few milliseconds to start the recording.
- S.E.E.N., body language, tone and matching cannot be scored from words. They are read-only skill pages.
- Rebuild Relief items (paused): latency budget and four manual gaps, see `docs/plan.md` sections 3 and 5.

## Next

First shift:

1. James plays the two calls and says what feels wrong.
2. Calls 3 and 4. Then the review pack goes to Hayden or Joelinda.
3. New Zealand voices for the prospects.
4. Speaking, with the classifier, once `ANTHROPIC_API_KEY` is in Netlify.
5. Password gate and Netlify deploy. Move the GIG assets out of the shared `public/` folder first.

GIG door (parked):

1. James plays it with the voice on and says what feels wrong: the weak choices, the Magnum look, and any voice line that needs re-recording.
1a. James decides what content a Magnum-branded demo teaches when it is shown to anyone other than GIG.
2. Deploy to Netlify behind the password gate.
3. AI classifier (`/api/turn`).
4. More donors (two more situations), and real conduct rules from the onboarding document.
5. Presenter mode and the review pack for GIG.

## Waiting on James

Rebuild Ready hosted mockup:

- Check the new lead-up wording, taken from Rhys on the 1 December call. The ownership question is still the manual's.
- Should the rep's lead-up lines be spoken aloud as well as typed? They are text only. The homeowner's replies are recorded.
- The site password was shown in a photo in the chat. Change it in Netlify before giving the link to Rhys.
- What turn he uses on the partner objection in the field, if it differs from module 4.2, so the role play accepts it.

First shift:

- The four questions at the end of the review pack (wrap code after a recording refusal, the "Over 60s" code, which breaches are critical, the DNC wording).
- The Intro's logo and colours, if the shift should wear them. It wears the Magnum look for now.
- Whether the Agent Hub pages should be behind a password.

GIG door (parked):

- GIG website (colours and fonts), onboarding document (rules of conduct), campaign brief or OK for a fictional placeholder charity.
- A Netlify site for this repo, with `SITE_PASSWORD` and `GATE_SECRET` set in its environment variables.
- Where the GIG manual should live for future sessions.

- Netlify site, with `SITE_PASSWORD` and `GATE_SECRET` set. Functions region Sydney if the plan allows. `[NEEDS CONFIRMING]`
- `ANTHROPIC_API_KEY` before phase 6. `ELEVENLABS_API_KEY` and voice picks before phase 7.
- Framework section 17 additions.
- Decision on held-back manual lines, and lines for the four gaps.
- Sign-off on proposed compliance additions: deadline language, fourth loop, right to manage own claim.
- Fictional phone number range for customers.
