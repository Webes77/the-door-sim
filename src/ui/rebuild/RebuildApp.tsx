import { useEffect, useMemo, useRef, useState } from "react";
import { rebuild as pack } from "../../content/rebuildPack";
import { asset } from "../../content/text";
import { retry, signoff, start, type RpState } from "../../engine/roleplay/engine";
import { hush, unlock } from "../sound";
import { Brief, Door, SignOff, Top } from "./Roleplay";
import "./rebuild.css";

type Role = "rep" | "owner";
type View = "land" | "login" | "home" | "rules" | "brief" | "door" | "signoff";
type Results = Record<string, RpState>;
type Signed = { name: string; on: string } | null;
const TODAY = 4; // the day this mockup opens on
const NN_TODAY = 10; // the non-negotiable the day four role plays sign off

const Logo = () => <img className="rr-logo" src={asset("art/rebuild/logo-light.svg")} alt={pack.client.name} />;
const scenIndex = (id: string) => pack.scenarios.findIndex((s) => s.id === id);
const signedIn = (results: Results) => pack.scenarios.map((s) => (results[s.id] ? signoff(results[s.id], s) : null));

export function RebuildApp() {
  const [view, setView] = useState<View>("land");
  const [user, setUser] = useState<{ name: string; role: Role } | null>(null);
  const [scen, setScen] = useState(0);
  const [state, setState] = useState<RpState>(() => start(pack.scenarios[0]));
  const [results, setResults] = useState<Results>({});
  const [declared, setDeclared] = useState<Signed>(null);
  const [run, setRun] = useState(0); // one door visit: a fresh mount each time
  const rp = pack.scenarios[scen];
  const popping = useRef(false);

  useEffect(() => { document.title = `${pack.client.programme} · ${pack.client.name}`; }, []);
  // The browser's back button walks back through the screens.
  useEffect(() => {
    try { history.replaceState({ view: "land" }, ""); } catch { /* no history here */ }
    const onPop = (e: PopStateEvent) => { popping.current = true; hush(); setView((e.state?.view as View) ?? "land"); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    if (popping.current) { popping.current = false; return; }
    try { if (history.state?.view !== view) history.pushState({ view }, ""); } catch { /* no history here */ }
  }, [view]);

  const home = () => { hush(); setView("home"); };
  const open = (id: string) => { const i = scenIndex(id); if (i >= 0) { setScen(i); setView("brief"); } };
  const begin = () => { setState(start(rp)); setRun((n) => n + 1); setView("door"); };
  const finish = (s: RpState) => { setResults((r) => ({ ...r, [rp.id]: s })); setView("signoff"); };

  if (view === "land") return <Landing onLogin={() => setView(user ? "home" : "login")} />;
  if (view === "login" || !user) return <Login onBack={() => setView("land")} onIn={(u) => { setUser(u); setView("home"); }} />;
  if (view === "brief") return <Brief rp={rp} onBack={home} onGo={begin} />;
  if (view === "door" && !state.over) return <Door key={run} rp={rp} state={state} setState={setState} onDone={finish} onQuit={home} />;
  if (view === "signoff" && results[rp.id]) {
    return <SignOff rp={rp} state={results[rp.id]} onAgain={() => { unlock(); begin(); }} onHome={home}
      onRetry={(round) => { unlock(); setState(retry(results[rp.id], round, rp)); setRun((n) => n + 1); setView("door"); }} />;
  }
  if (view === "rules") return <Rules name={user.name} declared={declared} onSign={setDeclared} result={signedIn(results)[scenIndex(pack.compliance.drill)]} onDrill={() => open(pack.compliance.drill)} onBack={home} />;

  return (
    <main className="rr">
      <header className="rr-bar">
        <div className="rr-wrap">
          <button className="rr-tab" onClick={home} aria-label="Dashboard"><Logo /></button>
          <strong>{pack.client.programme}</strong>
          <div className="rr-switch" role="radiogroup" aria-label="View">
            {(["rep", "owner"] as Role[]).map((r) => (
              <button key={r} role="radio" aria-checked={user.role === r} className={user.role === r ? "on" : ""} onClick={() => setUser({ ...user, role: r })}>{r === "rep" ? "Rep view" : "Owner view"}</button>
            ))}
          </div>
          <span>{user.name}</span>
          <button className="rr-out" onClick={() => { setUser(null); setView("land"); }}>Log out</button>
        </div>
      </header>
      {user.role === "rep"
        ? <RepHome name={user.name} results={results} declared={declared} onOpen={open} onRules={() => setView("rules")} />
        : <OwnerHome results={results} declared={declared} />}
    </main>
  );
}

function Landing({ onLogin }: { onLogin: () => void }) {
  const c = pack.client;
  return (
    <main className="rr">
      <section className="rr-hero">
        <img src={asset("art/rebuild/hero.jpg")} alt="" />
        <div className="rr-hero-panel">
          <div className="rr-tab"><Logo /></div>
          <p className="rr-kicker">{c.programme}</p>
          <h1>{c.headline[0]} <em>{c.headline[1]}</em></h1>
          <p className="rr-lead">{c.landing}</p>
          <button className="rr-btn teal" onClick={onLogin}>Log in</button>
          <p className="rr-draft">{c.draftLabel}</p>
        </div>
      </section>
      <div className="rr-wrap rr-points">
        {c.points.map((p, i) => (
          <article key={p.h}>
            <span className="rr-num" aria-hidden="true">{i + 1}</span>
            <h3>{p.h}</h3>
            <p>{p.p}</p>
          </article>
        ))}
      </div>
      <div className="rr-wrap"><p className="rr-foot" style={{ paddingBottom: 28 }}>{c.footer}</p></div>
    </main>
  );
}

function Login({ onIn, onBack }: { onIn: (u: { name: string; role: Role }) => void; onBack: () => void }) {
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("rep");
  return (
    <main className="rr rr-login">
      <form className="rr-login-form" onSubmit={(e) => { e.preventDefault(); unlock(); onIn({ name: name.trim() || (role === "rep" ? "New rep" : "Owner"), role }); }}>
        <button type="button" className="rr-tab" onClick={onBack} aria-label="Back to the start"><Logo /></button>
        <p className="rr-kicker">{pack.client.programme}</p>
        <h1>Log in</h1>
        <label>
          <span className="rr-label">Your first name</span>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </label>
        <div>
          <p className="rr-label" style={{ marginBottom: 6 }}>Log in as</p>
          <div className="rr-seg" role="radiogroup" aria-label="Log in as">
            <button type="button" role="radio" aria-checked={role === "rep"} className={role === "rep" ? "on" : ""} onClick={() => setRole("rep")}>Rep<small>Do the field week</small></button>
            <button type="button" role="radio" aria-checked={role === "owner"} className={role === "owner" ? "on" : ""} onClick={() => setRole("owner")}>Owner<small>See the intake</small></button>
          </div>
        </div>
        <button className="rr-btn" type="submit">Log in</button>
        <button className="rr-link dark" type="button" onClick={onBack}>Back to the start</button>
        <p className="rr-foot">{pack.client.loginNote}</p>
      </form>
      <div className="rr-login-art" aria-hidden="true">
        <img src={asset(`${pack.scenarios[0].art}/sceptical.jpg`)} alt="" />
        <p>{pack.client.loginArt}</p>
      </div>
    </main>
  );
}

function RepHome({ name, results, declared, onOpen, onRules }: { name: string; results: Results; declared: Signed; onOpen: (id: string) => void; onRules: () => void }) {
  const done = signedIn(results);
  const [mock, setMock] = useState("");
  const today = pack.week.find((d) => d.day === TODAY)!;
  const nn = pack.nonnegotiables, sample = pack.sample.rep, mods = pack.modules;
  const day4 = pack.scenarios.map((s, i) => ({ s, d: done[i] })).filter((x) => x.s.signs === NN_TODAY);
  const allSigned = day4.every((x) => x.d?.signed), tried = day4.some((x) => x.d);
  const drill = done[scenIndex(pack.compliance.drill)];
  // Stage 0 is none, 1 taught, 2 understood, 3 applied. Earlier days are sample data. Today's item is live.
  const stage = (n: number) => (n === NN_TODAY ? (allSigned ? 3 : tried ? 2 : 1) : sample.applied.includes(n) ? 3 : (sample.understood as number[]).includes(n) ? 2 : sample.taught.includes(n) ? 1 : 0);
  const applied = nn.items.filter((it) => stage(it.n) === 3).length;
  const modDone = (m: (typeof mods.modules)[number]) => (m.day < TODAY ? true : m.play ? !!done[scenIndex(m.play)]?.signed : false);
  const modsDone = mods.modules.filter(modDone).length;
  const next = day4.find((x) => !x.d?.signed)?.s ?? (drill?.signed ? null : pack.scenarios[scenIndex(pack.compliance.drill)]);
  const pct = Math.round((modsDone / mods.modules.length) * 100);

  return (
    <>
      <section className="rr-band rr-dash">
        <div className="rr-wrap">
          <div className="rr-dash-text">
            <p className="rr-kicker">Day {TODAY} of {pack.week.length} · {today.title}</p>
            <h1>{name}, <em>day four</em></h1>
            <p className="rr-lead">{today.line}</p>
            {next
              ? <button className="rr-btn teal" data-next onClick={() => { unlock(); onOpen(next.id); }}>Continue: {next.name}</button>
              : <p className="rr-tag good">Everything open today is signed off</p>}
          </div>
          <img className="rr-dash-art" src={asset(`${pack.scenarios[0].art}/sceptical.jpg`)} alt="" />
        </div>
        <ol className="rr-track rr-wrap" aria-label="Field week">
          {pack.week.map((d) => (
            <li key={d.day} className={d.day < TODAY ? "done" : d.day === TODAY ? "now" : ""}>
              <b>{d.day}</b><span>{d.title}</span><i>{d.day < TODAY ? "Done" : d.day === TODAY ? "Today" : "To come"}</i>
            </li>
          ))}
        </ol>
      </section>

      <div className="rr-wrap rr-body">
        <p className="rr-label">Where you are at</p>
        <div className="rr-stat">
          <div><b>{pct}<small>%</small></b><span>Of the field week signed off</span><i className="rr-meter"><i style={{ width: `${pct}%` }} /></i></div>
          <div><b>{modsDone}<small> of {mods.modules.length}</small></b><span>Modules signed off</span></div>
          <div><b>{applied}<small> of {nn.items.length}</small></b><span>Non-negotiables applied</span></div>
          <div><b>{declared && drill?.signed ? "Done" : declared || drill ? "Part" : "Open"}</b><span>Onboarding compliance</span></div>
        </div>

        <p className="rr-label">Open today</p>
        <div className="rr-plays">
          {pack.scenarios.map((s, i) => (
            <article key={s.id} className="rr-play">
              <div className="rr-play-art"><img src={asset(`${s.art}/${s.group === "compliance" ? "hesitate" : "open"}.jpg`)} alt="" />
                <span className="rr-tag miss">{s.group === "compliance" ? "Compliance" : `Module ${pack.modules.modules.find((m) => m.play === s.id)?.id ?? ""}`}</span></div>
              <div className="rr-play-body">
                <p className="rr-label">{s.who}</p>
                <h2>{s.name}</h2>
                <p>{s.blurb}</p>
                <div className="rr-play-foot">
                  <button className="rr-btn" data-scen={s.id} onClick={() => { unlock(); onOpen(s.id); }}>{done[i] ? "Do it again" : "Start"}</button>
                  {done[i] && <span className={`rr-tag ${done[i]!.signed ? "good" : "miss"}`}>{done[i]!.signed ? "Signed off" : "Not yet"}</span>}
                </div>
              </div>
            </article>
          ))}
        </div>

        <section className="rr-comp">
          <img src={asset("art/rebuild/line.jpg")} alt="" />
          <div>
            <p className="rr-kicker">{pack.compliance.title}</p>
            <h2>The lines you <em>never</em> cross</h2>
            <p>{pack.compliance.lead}</p>
            <div className="rr-comp-steps">
              <span className={`rr-tag ${declared ? "good" : "wait"}`}>1 Declaration {declared ? "signed" : "open"}</span>
              <span className={`rr-tag ${drill?.signed ? "good" : drill ? "miss" : "wait"}`}>2 Spoken check {drill?.signed ? "passed" : drill ? "not yet" : "open"}</span>
            </div>
            <button className="rr-btn teal" id="rules" onClick={onRules}>Open compliance</button>
          </div>
        </section>

        <p className="rr-label">Field week modules</p>
        <div className="rr-mods">
          {pack.week.map((d) => (
            <section key={d.day} className={d.day === TODAY ? "now" : d.day > TODAY ? "later" : ""}>
              <div className="rr-mod-art"><img src={asset((mods.art as Record<string, string>)[String(d.day)])} alt="" /><b>{d.day}</b></div>
              <h3>{d.title}</h3>
              <ul>
                {mods.modules.filter((m) => m.day === d.day).map((m) => (
                  <li key={m.id}>
                    <button onClick={() => (m.play ? (unlock(), onOpen(m.play)) : setMock(m.id))} disabled={d.day > TODAY}>
                      <span>{m.id}</span><strong>{m.title}</strong>
                      <i className={`rr-tag ${modDone(m) ? "good" : d.day === TODAY ? "miss" : "wait"}`}>{modDone(m) ? "Signed off" : d.day === TODAY ? "Open" : "Locked"}</i>
                    </button>
                    {mock === m.id && <p className="rr-ev">{mods.mock}</p>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="rr-cols even">
          <div className="rr-col"><AskManual /></div>
          <div className="rr-col">
            <p className="rr-label">Non-negotiables sign-off</p>
            <div className="rr-nn">
              <div className="rr-nn-head"><span /><span>{nn.intro}</span>{nn.stages.map((s) => <span key={s} title={s}>{s[0]}</span>)}</div>
              <ol>
                {nn.items.map((it) => (
                  <li key={it.n} className={it.n === NN_TODAY ? "now" : ""}>
                    <span>{String(it.n).padStart(2, "0")}</span>
                    <span>{it.title}</span>
                    {nn.stages.map((s, k) => <i key={s} className={`rr-pip ${stage(it.n) > k ? "on" : ""}`} role="img" aria-label={`${s}: ${stage(it.n) > k ? "yes" : "no"}`} />)}
                  </li>
                ))}
              </ol>
            </div>
            <p className="rr-foot">T taught, U understood, A applied. Day four is live from your role plays. Days one to three are sample data.</p>
          </div>
        </div>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </>
  );
}

function Rules({ name, declared, onSign, result, onDrill, onBack }: { name: string; declared: Signed; onSign: (s: Signed) => void; result: ReturnType<typeof signedIn>[number]; onDrill: () => void; onBack: () => void }) {
  const c = pack.compliance;
  const [read, setRead] = useState<string[]>(declared ? c.rules.map((r) => r.id) : []);
  const [typed, setTyped] = useState("");
  const all = read.length === c.rules.length;
  const toggle = (id: string) => setRead((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));
  return (
    <main className="rr">
      <Top onBack={onBack} label={c.title} />
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">{c.title} · {read.length} of {c.rules.length} read</p>
          <h1>The lines you <em>never</em> cross</h1>
          <p className="rr-lead">{c.lead}</p>
        </div>
      </section>
      <div className="rr-wrap rr-body">
        <div className="rr-cols">
          <div className="rr-col">
            <p className="rr-label">1 Read each rule</p>
            {c.rules.map((r, i) => (
              <article key={r.id} className={`rr-rule ${read.includes(r.id) ? "on" : ""}`}>
                <span className="rr-num" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3>{r.rule}</h3>
                  <blockquote className="rr-quote">{r.quote}<cite>{pack.client.source}, module {r.module}</cite></blockquote>
                </div>
                <button className="rr-tick" role="checkbox" aria-checked={read.includes(r.id)} aria-label={`Read: ${r.rule}`} disabled={!!declared} onClick={() => toggle(r.id)}>{read.includes(r.id) ? "Read" : "Mark read"}</button>
              </article>
            ))}
          </div>
          <div className="rr-col rr-sticky">
            <section className="rr-card" id="declare">
              <p className="rr-label">2 Sign the declaration</p>
              <p><strong>{c.declaration}</strong></p>
              {declared ? (
                <p className="rr-signed">Signed by {declared.name} on {declared.on}</p>
              ) : (
                <form className="rr-ask" onSubmit={(e) => { e.preventDefault(); onSign({ name: typed.trim(), on: new Date().toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }) }); }}>
                  <input id="sign" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={all ? `Type your name, ${name}` : "Read every rule first"} disabled={!all} autoComplete="off" />
                  <button className="rr-btn small" type="submit" disabled={!all || !typed.trim()}>Sign</button>
                </form>
              )}
              <p className="rr-foot">{c.declarationNote}</p>
            </section>
            <section className="rr-card">
              <p className="rr-label">3 Hold them out loud {result && <span className={`rr-tag ${result.signed ? "good" : "miss"}`}>{result.signed ? "Passed" : "Not yet"}</span>}</p>
              <p>A homeowner asks you three things that are not yours to answer. Show you can pass each one on.</p>
              <button className="rr-btn" id="drill" onClick={() => { unlock(); onDrill(); }}>{result ? "Do the spoken check again" : "Start the spoken check"}</button>
            </section>
          </div>
        </div>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </main>
  );
}

/** Answers only from the manual entries in the pack, each with its module. No match means no answer. */
function searchManual(q: string) {
  const text = q.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9\- ]/g, " ");
  const words = text.split(/\s+/).filter((w) => w.length > 2);
  return pack.manual.entries
    .map((e) => {
      const keys = e.keywords.map((k) => k.replace(/'/g, ""));
      const body = `${e.title} ${e.text}`.toLowerCase();
      const score = keys.filter((k) => new RegExp(`\\b${k.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}`).test(text)).length * 3 + words.filter((w) => body.includes(w)).length * 0.4;
      return { e, score };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.e);
}

function AskManual() {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const hits = useMemo(() => (asked ? searchManual(asked) : []), [asked]);
  return (
    <section className="rr-card" id="ask">
      <p className="rr-label">Ask the manual</p>
      <form className="rr-ask" onSubmit={(e) => { e.preventDefault(); setAsked(q); }}>
        <input id="askq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What did the homeowner say?" autoComplete="off" />
        <button className="rr-btn small" type="submit" disabled={!q.trim()}>Ask</button>
      </form>
      <div className="rr-chips">
        {pack.manual.tryThese.map((t) => <button key={t} type="button" onClick={() => { setQ(t); setAsked(t); }}>{t}</button>)}
      </div>
      {asked && (hits.length
        ? hits.map((h) => <blockquote key={h.module + h.title} className="rr-quote">{h.text}<cite>{h.title}. {pack.client.source}, module {h.module}</cite></blockquote>)
        : <p className="rr-ev">{pack.manual.none}</p>)}
    </section>
  );
}

function OwnerHome({ results, declared }: { results: Results; declared: Signed }) {
  const s = pack.sample, rp = pack.scenarios[0];
  const done = signedIn(results);
  const mine = done.flatMap((d, i) => (d ? [{ d, sc: pack.scenarios[i], st: results[pack.scenarios[i].id] }] : []));
  const drill = done[scenIndex(pack.compliance.drill)];
  const signed = s.cohort.filter((r) => r.dayFour === "Signed off").length;
  const max = Math.max(...s.slips.map((x) => x.count));
  const check = (id: string) => rp.checklist.find((c) => c.id === id)?.text ?? id;
  const avoid = (id: string) => rp.avoid.find((a) => a.id === id);
  const tag = (v: string) => (/^(Signed|Passed)/.test(v) ? "good" : /^Not (yet|signed)$/.test(v) ? "miss" : "wait");
  return (
    <>
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">Field week · Current intake</p>
          <h1>Who is <em>ready</em></h1>
          <p className="rr-lead">Each sign-off is backed by the words the rep used.</p>
        </div>
      </section>
      <div className="rr-wrap rr-body">
        <p className="rr-draft">{s.label}</p>
        <div className="rr-stat">
          <div><b>{s.cohort.length}</b><span>Reps in the field week</span></div>
          <div><b>{signed}</b><span>Signed off on day four</span></div>
          <div><b>{s.cohort.filter((r) => r.declaration === "Signed").length}<small> of {s.cohort.length}</small></b><span>Compliance declarations signed</span></div>
          <div><b>{s.cohort.reduce((n, r) => n + r.caught, 0)}</b><span>Ruled-out lines caught in practice</span></div>
        </div>

        {(mine.length > 0 || declared) && (
          <>
            <p className="rr-label">Live from this session</p>
            {declared && <div className="rr-callout"><p><strong>Compliance declaration signed</strong> by {declared.name} on {declared.on}.</p></div>}
            {mine.map(({ d, sc, st }) => (
              <article key={sc.id} className="rr-card">
                <p className="rr-label">{sc.name} <span className={`rr-tag ${d.signed ? "good" : "miss"}`}>{d.signed ? "Signed off" : "Not yet"}</span></p>
                <div className="rr-table">
                  {d.checks.filter((c) => c.state !== "not_tested").map((c) => (
                    <div key={c.id} className="rr-row">
                      <strong>{c.text}</strong><span className={`rr-tag ${c.state === "shown" ? "good" : "miss"}`}>{c.state === "shown" ? "Shown" : "Not yet"}</span>
                      {c.evidence.slice(0, 1).map((e, i) => <p key={i} className="rr-ev">Rep said: "{e}"</p>)}
                    </div>
                  ))}
                </div>
                {d.avoided.map((a, i) => <p key={i} className="rr-ev"><strong>{a.label}</strong> (module {a.source}): "{a.text}"</p>)}
                <p className="rr-foot">{st.log.length} things said. {d.won} of {d.rounds} held.</p>
              </article>
            ))}
          </>
        )}

        <div className="rr-cols">
          <div className="rr-col">
            <p className="rr-label">The intake</p>
            <div className="rr-scroll">
              <table className="rr-grid">
                <thead><tr><th>Rep</th><th>Day</th><th>Applied</th><th>Day four</th><th>Tries</th></tr></thead>
                <tbody>
                  {s.cohort.map((r) => (
                    <tr key={r.id}><td>{r.id}</td><td>{r.day}</td><td>{r.applied} of {pack.nonnegotiables.items.length}</td>
                      <td><span className={`rr-tag ${tag(r.dayFour)}`}>{r.dayFour}</span></td><td>{r.attempts}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="rr-label">Compliance register</p>
            <div className="rr-scroll">
              <table className="rr-grid" id="register">
                <thead><tr><th>Rep</th><th>Declaration</th><th>Spoken check</th><th>Caught in practice</th></tr></thead>
                <tbody>
                  {(declared || drill) && (
                    <tr className="me"><td>This session</td>
                      <td><span className={`rr-tag ${declared ? "good" : "miss"}`}>{declared ? "Signed" : "Not signed"}</span></td>
                      <td><span className={`rr-tag ${drill?.signed ? "good" : drill ? "miss" : "wait"}`}>{drill?.signed ? "Passed" : drill ? "Not yet" : "Not started"}</span></td>
                      <td>{mine.reduce((n, m) => n + m.d.avoided.length, 0)}</td></tr>
                  )}
                  {s.cohort.map((r) => (
                    <tr key={r.id}><td>{r.id}</td>
                      <td><span className={`rr-tag ${tag(r.declaration)}`}>{r.declaration}</span></td>
                      <td><span className={`rr-tag ${tag(r.drill)}`}>{r.drill}</span></td><td>{r.caught}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="rr-col">
            <p className="rr-label">Where the intake slips on day four</p>
            <div className="rr-bars">
              {s.slips.map((x) => (
                <div key={x.check}><span>{check(x.check)}</span><b>{x.count}</b><i style={{ width: `${(x.count / max) * 100}%` }} /></div>
              ))}
            </div>
            <p className="rr-foot">Count of role plays where the item was not yet shown.</p>
            <p className="rr-label">Wording caught in practice</p>
            {s.caught.map((c) => {
              const a = avoid(c.avoid);
              return (
                <div key={c.avoid} className="rr-callout warn">
                  <p><strong>{a?.label}.</strong> Module {a?.source}. Caught {c.count} {c.count === 1 ? "time" : "times"}.</p>
                  <p className="rr-ev">A rep said: "{c.said}"</p>
                </div>
              );
            })}
            <p className="rr-foot">Caught in a role play, not at a real door. The rep saw the rule and the manual's wording straight away.</p>
          </div>
        </div>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </>
  );
}
