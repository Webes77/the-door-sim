import { useEffect, useMemo, useState } from "react";
import { quoteOf, rebuild as pack } from "../../content/rebuildPack";
import { asset, clean } from "../../content/text";
import { optionsFor, reduce, score, start, type LessonState } from "../../engine/lesson/engine";
import "./rebuild.css";

const steps = pack.lesson.steps;
const BAND = { strong: "Strong", getting_there: "Getting there", needs_work: "Needs work" } as const;
const PART = { spot: "Spot it", use: "Use it" } as const;
const newSeed = () => Number(new URLSearchParams(location.search).get("seed")) || Math.floor(Math.random() * 1e9) + 1;

function Logo({ dark }: { dark?: boolean }) {
  return <img className="rr-logo" src={asset(`art/rebuild/logo-${dark ? "dark" : "light"}.svg`)} alt={pack.client.name} />;
}

function Cite({ id }: { id: string }) {
  const q = quoteOf(id);
  return (
    <blockquote className="rr-quote">
      {clean(q.text)}
      <cite>{pack.client.manual}, {q.section}</cite>
    </blockquote>
  );
}

export function RebuildApp() {
  const [view, setView] = useState<"home" | "see" | "steps" | "debrief" | "team">("home");
  const [state, setState] = useState<LessonState>(() => start(newSeed()));
  const [done, setDone] = useState<LessonState | null>(null);
  const [reveal, setReveal] = useState<string | null>(null); // the option just picked on a "spot" step

  useEffect(() => { document.title = `${pack.client.title} · ${pack.client.name}`; }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [view, state.at, reveal]);

  const begin = () => { setState(start(newSeed())); setReveal(null); setView("see"); };
  const finishIfDone = (s: LessonState) => { if (s.at >= steps.length) { setDone(s); setView("debrief"); } };
  const pick = (id: string) => {
    const step = steps[state.at];
    if (step.part === "spot") { setReveal(id); return; }
    const next = reduce(state, { type: "answer", ids: [id] }, steps);
    setState(next); finishIfDone(next);
  };
  const next = () => {
    if (!reveal) return;
    const s = reduce(state, { type: "answer", ids: [reveal] }, steps);
    setReveal(null); setState(s); finishIfDone(s);
  };

  if (view === "see") {
    const see = pack.lesson.see;
    return (
      <main className="rr">
        <Top onBack={() => setView("home")} label={`Day ${pack.lesson.day} · See it`} />
        <section className="rr-band">
          <p className="rr-kicker">{pack.client.manual} · {pack.lesson.section}</p>
          <h1>The Three <em>Pillars</em></h1>
        </section>
        <div className="rr-body">
          <Cite id={see.lead} />
          {see.pillars.map((p, i) => (
            <article key={p.name} className="rr-card">
              <span className="rr-num" aria-hidden="true">{i + 1}</span>
              <p className="rr-label">{p.tag}</p>
              <h2>{p.name}</h2>
              <p>{clean(quoteOf(p.quote).text)}</p>
            </article>
          ))}
          <div className="rr-callout">
            <p className="rr-label">At the door</p>
            <p>{clean(quoteOf(see.door).text)}</p>
          </div>
          <button className="rr-btn" onClick={() => setView("steps")}>Got it. Show me some reps.</button>
        </div>
      </main>
    );
  }

  if (view === "steps") {
    const step = steps[state.at];
    if (!step) return null;
    const of = steps.filter((s) => s.part === step.part);
    const opts = optionsFor(state, steps);
    const chosen = reveal ? step.options.find((o) => o.id === reveal)! : null;
    return (
      <main className="rr">
        <Top onBack={() => setView("home")} label={`Day ${pack.lesson.day} · ${PART[step.part]} · ${of.indexOf(step) + 1} of ${of.length}`} />
        <section className="rr-band slim">
          <p className="rr-kicker">{step.who}</p>
          <p className="rr-sit">{step.text}</p>
        </section>
        <div className="rr-body">
          <h2 className="rr-ask">{step.ask}</h2>
          <div className="rr-opts">
            {opts.map((o) => (
              <button key={o.id} disabled={!!reveal} className={reveal === o.id ? "on" : ""} onClick={() => pick(o.id)}>{o.text}</button>
            ))}
          </div>
          {chosen && (
            <div className="rr-reveal" aria-live="polite">
              <p className={`rr-tag ${chosen.right ? "good" : "miss"}`}>{chosen.right ? "That's the one" : `Not this time. It's ${step.options.find((o) => o.right)!.text}.`}</p>
              <Cite id={chosen.quote} />
              <button className="rr-btn" onClick={next}>Next</button>
            </div>
          )}
        </div>
      </main>
    );
  }

  if (view === "debrief" && done) return <Debrief state={done} onAgain={begin} onHome={() => setView("home")} onTeam={() => setView("team")} />;

  if (view === "team") {
    const mine = done ? score(done, steps) : null;
    return (
      <main className="rr">
        <Top onBack={() => setView("home")} label="Trainer view" />
        <section className="rr-band">
          <p className="rr-kicker">Week one · Day 1</p>
          <h1>Who has <em>got it</em></h1>
        </section>
        <div className="rr-body">
          <p className="rr-draft">{pack.team.label}</p>
          <div className="rr-table">
            {[...(mine ? [{ name: "You", done: true, score: `${mine.right} of ${mine.total}`, slip: slipOf(done!) }] : []), ...pack.team.rows].map((r) => (
              <div key={r.name} className="rr-row">
                <strong>{r.name}</strong>
                <span className={`rr-tag ${r.done ? "good" : "wait"}`}>{r.done ? r.score : "Not started"}</span>
                {r.done && r.slip && <p>{r.slip}</p>}
              </div>
            ))}
          </div>
          <p className="rr-note">The trainer sees who has finished each day and where each person slipped, so the next session starts in the right place.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="rr">
      <section className="rr-band hero">
        <div className="rr-tab"><Logo /></div>
        <p className="rr-kicker">{pack.client.programme}</p>
        <h1>Week <em>one</em></h1>
        <p className="rr-lead">Five days. One idea a day, straight from the Field Manual. About five minutes each.</p>
      </section>
      <div className="rr-body">
        <p className="rr-draft">{pack.client.draftLabel}</p>
        <ol className="rr-days">
          {pack.week.map((d) => (
            <li key={d.day} className={d.open ? "open" : "locked"}>
              <span className="rr-num" aria-hidden="true">{d.day}</span>
              <div>
                <p className="rr-label">Day {d.day} · Field Manual {d.section}{d.open && done ? " · Done" : ""}</p>
                <h2>{d.title}</h2>
                <p>{d.line}</p>
                {d.open
                  ? <button className="rr-btn" onClick={begin}>{done ? "Do day 1 again" : "Start day 1"}</button>
                  : <p className="rr-lock">Opens after day {d.day - 1}</p>}
              </div>
            </li>
          ))}
        </ol>
        <button className="rr-btn ghost" onClick={() => setView("team")}>Trainer view</button>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </main>
  );
}

function slipOf(s: LessonState): string {
  const wrong = s.answers.filter((a) => !a.right).map((a) => steps.find((x) => x.id === a.step)!);
  return wrong.length ? `Slipped on: ${wrong.map((w) => w.who).join(", ")}` : "";
}

function Top({ onBack, label }: { onBack: () => void; label: string }) {
  return (
    <header className="rr-top">
      <button onClick={onBack} aria-label="Back to week one">Back</button>
      <span>{label}</span>
    </header>
  );
}

function Debrief({ state, onAgain, onHome, onTeam }: { state: LessonState; onAgain: () => void; onHome: () => void; onTeam: () => void }) {
  const s = useMemo(() => score(state, steps), [state]);
  return (
    <main className="rr">
      <Top onBack={onHome} label={`Day ${pack.lesson.day} · Debrief`} />
      <section className="rr-band">
        <p className="rr-kicker">The Three Pillars · {s.right} of {s.total}</p>
        <h1><em>{BAND[s.band]}.</em></h1>
      </section>
      <div className="rr-body">
        {state.answers.map((a, i) => {
          const step = steps.find((x) => x.id === a.step)!;
          const said = step.options.find((o) => o.id === a.optionId)!;
          const right = step.options.find((o) => o.right)!;
          return (
            <article key={a.step} className="rr-card">
              <span className="rr-num" aria-hidden="true">{i + 1}</span>
              <p className="rr-label">{PART[step.part]} · {step.who} <span className={`rr-tag ${a.right ? "good" : "miss"}`}>{a.right ? "Right" : "Missed"}</span></p>
              <p>{step.text}</p>
              <p className="rr-said">You said: {said.text}</p>
              {!a.right && <p className="rr-said">The manual's answer: {right.text}</p>}
              <Cite id={said.quote} />
            </article>
          );
        })}
        <button className="rr-btn" onClick={onHome}>Back to week one</button>
        <button className="rr-btn ghost" onClick={onAgain}>Do day 1 again</button>
        <button className="rr-btn ghost" onClick={onTeam}>See the trainer view</button>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </main>
  );
}
