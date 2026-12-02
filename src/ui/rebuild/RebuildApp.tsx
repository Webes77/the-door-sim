import { useEffect, useMemo, useRef, useState } from "react";
import { rebuild as pack } from "../../content/rebuildPack";
import { asset, clean } from "../../content/text";
import { retry, signoff, start, type RpState } from "../../engine/roleplay/engine";
import { hush, unlock } from "../sound";
import { Brief, Door, SignOff, type Edits, type Level } from "./Roleplay";
import { Prep } from "./Prep";
import { Board, FieldPass, Ring, passItems, rankOf, type Progress } from "./Board";
import { usePhone } from "./usePhone";
import "./rebuild.css";

type Role = "rep" | "owner";
type View = "land" | "login" | "home" | "plays" | "modules" | "prep" | "board" | "rules" | "manual" | "content" | "brief" | "door" | "signoff";
const NAV: [View, string][] = [["home", "Dashboard"], ["plays", pack.areas.plays.nav], ["modules", "First week"], ["prep", pack.areas.nav], ["board", pack.board.nav], ["rules", "The rules"], ["manual", "Field Manual"], ["content", "Update training"]];
type Results = Record<string, RpState>;
type Signed = { name: string; on: string } | null;
const TODAY = 4; // the day this mockup opens on
const NN_TODAY = 10; // the non-negotiable the day four role plays sign off

// The phone's bottom bar: five places a thumb can reach. The rules and the first week open from Home.
const TABS: [View, keyof typeof pack.areas.home.phone.tabs, string][] = [
  ["home", "home", "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10"],
  ["plays", "plays", "M4 5h16v11H10l-4.5 4v-4H4z"],
  ["prep", "prep", "M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11zM12 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z"],
  ["board", "board", "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v4M8.5 20h7"],
  ["manual", "manual", "M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8.5h6"],
];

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
  const [edits, setEdits] = useState<Edits>({}); // manual wording changed on the Content page
  const [level, setLevel] = useState<Level>(1); // how much help the rep gets at the door
  const [fm, setFm] = useState(""); // the Field Manual section a module link opened
  const [passed, setPassed] = useState<Record<string, number>>({}); // the highest level each role play was signed off at
  // Area prep: the openers tapped in each case study. The demo rep opens partway through, with the last three already done.
  const [prepPicked, setPrepPicked] = useState<Record<string, number[]>>(() => Object.fromEntries(pack.areas.cases.slice(-3).map((k) => [k.id, k.options.flatMap((o, i) => (o.fit ? [i] : []))])));
  const [prepFirst, setPrepFirst] = useState<Record<string, boolean>>(() => Object.fromEntries(pack.areas.cases.slice(-3).map((k) => [k.id, true]))); // and whether the first tap in each was a fit
  const [menu, setMenu] = useState(false); // the phone's profile sheet
  const prepFound = pack.areas.cases.filter((k) => k.options.every((o, i) => !o.fit || (prepPicked[k.id] ?? []).includes(i))).length;
  const prep = { done: prepFound === pack.areas.cases.length, n: prepFound, right: Object.values(prepFirst).filter(Boolean).length };
  const rp = pack.scenarios[scen];
  const popping = useRef(false);
  // An owner looking through the rep's screens sees them as the sample rep, never as a rep called "Owner".
  const repName = user && !(user.role === "owner" && user.name === "Owner") ? user.name : pack.client.demoRep;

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
  const openFm = (id: string) => { setFm(id); setView("manual"); };
  const begin = () => { setState(start(rp)); setRun((n) => n + 1); setView("door"); };
  const finish = (s: RpState) => {
    setResults((r) => ({ ...r, [rp.id]: s }));
    if (signoff(s, rp).signed) setPassed((x) => ({ ...x, [rp.id]: Math.max(x[rp.id] ?? 0, level) }));
    setView("signoff");
  };

  const enter = (role: Role) => { unlock(); setUser({ name: role === "rep" ? pack.client.demoRep : "Owner", role }); setView("home"); };
  if (view === "land") return <Landing onLogin={() => setView(user ? "home" : "login")} onEnter={enter} />;
  if (view === "login" || !user) return <Login onBack={() => setView("land")} onIn={(u) => { setUser(u); setView("home"); }} />;
  if (view === "brief") return <Brief rp={rp} edits={edits} level={level} setLevel={setLevel} onBack={home} onGo={begin} onOne={(i) => { setState(retry(start(rp), i, rp)); setRun((n) => n + 1); setView("door"); }} />;
  if (view === "door") return <Door key={run} rp={rp} name={repName} level={level} edits={edits} state={state} setState={setState} onDone={finish} onQuit={home} />;
  if (view === "signoff" && results[rp.id]) {
    return <SignOff rp={rp} edits={edits} state={results[rp.id]} onAgain={() => { unlock(); begin(); }} onHome={home}
      onRetry={(round) => { unlock(); setState(retry(results[rp.id], round, rp)); setRun((n) => n + 1); setView("door"); }} />;
  }

  // The rep's own progress, from this session's results.
  const done = signedIn(results);
  const progress: Progress = {
    declared: !!declared,
    drill: !!done[scenIndex(pack.compliance.drill)]?.signed,
    plays: pack.scenarios.filter((s) => s.group !== "compliance").map((s) => ({ name: s.name, level: passed[s.id] ?? 0 })),
    prep: prep.done,
    signed: done.filter((d) => d?.signed).length,
    firstTry: Object.values(results).reduce((n, r) => n + r.rounds.filter((x) => x.won && (x.slips ?? 0) === 0).length, 0),
    areas: prep.n,
  };

  return (
    <main className="rr">
      <header className="rr-bar">
        <div className="rr-wrap">
          <button className="rr-tab" onClick={home} aria-label="Dashboard"><Logo /></button>
          <nav className="rr-nav" aria-label="Sections">
            {NAV.filter(([v]) => v !== "content" || user.role === "owner").map(([v, label]) => <button key={v} className={view === v || (v === "home" && !NAV.some(([x]) => x === view)) ? "on" : ""} onClick={() => { if (v !== "manual") setFm(""); setView(v); }}>{label}</button>)}
          </nav>
          <div className="rr-switch" role="radiogroup" aria-label="View">
            {(["rep", "owner"] as Role[]).map((r) => (
              <button key={r} role="radio" aria-checked={user.role === r} className={user.role === r ? "on" : ""} onClick={() => { setUser({ ...user, role: r }); setView("home"); }}>{r === "rep" ? "Rep view" : "Owner view"}</button>
            ))}
          </div>
          <span className="rr-who">{user.name}</span>
          <button className="rr-out" onClick={() => { setUser(null); setView("land"); }}>Log out</button>
          <button className="rr-me" aria-label="Your account" aria-expanded={menu} onClick={() => setMenu(!menu)}>{user.name.slice(0, 1).toUpperCase()}</button>
        </div>
        {menu && (
          <div className="rr-mesheet">
            <p>{user.name}</p>
            <div role="radiogroup" aria-label="View">
              {(["rep", "owner"] as Role[]).map((r) => (
                <button key={r} role="radio" aria-checked={user.role === r} className={user.role === r ? "on" : ""} onClick={() => { setMenu(false); setUser({ ...user, role: r }); setView("home"); }}>{r === "rep" ? "Rep view" : "Owner view"}</button>
              ))}
            </div>
            {user.role === "owner" && <button onClick={() => { setMenu(false); setView("content"); }}>Update training</button>}
            <button onClick={() => { setMenu(false); setUser(null); setView("land"); }}>Log out</button>
          </div>
        )}
      </header>
      {view === "modules" ? <Modules results={results} onOpen={open} onFm={openFm} />
        : view === "rules" ? <Rules name={user.name} declared={declared} onSign={setDeclared} result={signedIn(results)[scenIndex(pack.compliance.drill)]} onDrill={() => open(pack.compliance.drill)} />
        : view === "plays" ? <RolePlays results={results} onOpen={open} />
        : view === "prep" ? <Prep name={repName} picked={prepPicked} setPicked={setPrepPicked} first={prepFirst} setFirst={setPrepFirst} />
        : view === "board" ? <Board name={repName} p={progress} />
        : view === "manual" ? <Manual focus={fm} />
        : view === "content" && user.role === "owner" ? <Content name={user.name} edits={edits} onSave={setEdits} />
        : user.role === "rep" ? <RepHome name={repName} results={results} declared={declared} onOpen={open} onGo={setView} progress={progress} />
        : <OwnerHome name={user.name} results={results} declared={declared} onBoard={() => setView("board")} />}
      <nav className="rr-tabbar" aria-label="Main">
        {TABS.map(([v, k, icon]) => (
          <button key={v} className={view === v || (v === "home" && !TABS.some(([x]) => x === view)) ? "on" : ""} onClick={() => { setMenu(false); if (v !== "manual") setFm(""); setView(v); }}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={icon} /></svg>
            {pack.areas.home.phone.tabs[k]}
          </button>
        ))}
      </nav>
    </main>
  );
}

function Landing({ onLogin, onEnter }: { onLogin: () => void; onEnter: (r: Role) => void }) {
  const c = pack.client;
  return (
    <main className="rr">
      <section className="rr-hero">
        <img src={asset("art/rebuild/hero.jpg")} alt="" />
        <div className="rr-hero-panel">
          <div className="rr-tab"><Logo /></div>
          <p className="rr-kicker">{c.programme}</p>
          <h1>{c.headline[0]} <em>{c.headline[1]}</em></h1>
          <p className="rr-lead rr-lead-long">{c.landing}</p>
          <p className="rr-lead rr-lead-short">{c.landingShort}</p>
          <div className="rr-enter">
            <button className="rr-btn teal" onClick={() => onEnter("rep")}>{c.enter.rep}</button>
            <button className="rr-btn line" onClick={() => onEnter("owner")}>{c.enter.owner}</button>
          </div>
          <button className="rr-link" onClick={onLogin}>{c.enter.name}</button>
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
      <section className="rr-inside">
        <div className="rr-wrap">
          <div className="rr-h"><h2>{c.inside.title}</h2></div>
          <div className="rr-tiles">
            {c.inside.items.map((it) => (
              <article key={it.h}><div><img src={asset(it.art)} alt="" /></div><h3>{it.h}</h3><p>{it.p}</p></article>
            ))}
          </div>
          <button className="rr-btn" onClick={onLogin}>Log in to the demo</button>
        </div>
      </section>
      <div className="rr-wrap"><p className="rr-foot" style={{ padding: "28px 0" }}>{c.footer}</p></div>
    </main>
  );
}

function Login({ onIn, onBack }: { onIn: (u: { name: string; role: Role }) => void; onBack: () => void }) {
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("rep");
  return (
    <main className="rr rr-login">
      <form className="rr-login-form" onSubmit={(e) => { e.preventDefault(); unlock(); onIn({ name: name.trim() || (role === "rep" ? pack.client.demoRep : "Owner"), role }); }}>
        <button type="button" className="rr-tab" onClick={onBack} aria-label="Back to the start"><Logo /></button>
        <p className="rr-kicker">{pack.client.programme}</p>
        <h1>Log in</h1>
        <label>
          <span className="rr-label">Your first name</span>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={role === "rep" ? pack.client.demoRep : ""} autoComplete="off" />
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
        <img src={asset("art/rebuild/roof.jpg")} alt="" />
        <blockquote>{pack.client.loginArt}<cite>{pack.client.source}, module {pack.client.loginArtSource}</cite></blockquote>
      </div>
    </main>
  );
}

function useProgress(results: Results) {
  const done = signedIn(results);
  const nn = pack.nonnegotiables, sample = pack.sample.rep, mods = pack.modules.modules;
  const day4 = pack.scenarios.map((s, i) => ({ s, d: done[i] })).filter((x) => x.s.signs === NN_TODAY);
  const allSigned = day4.every((x) => x.d?.signed), tried = day4.some((x) => x.d);
  // Stage 0 is none, 1 taught, 2 understood, 3 applied. Earlier days are sample data. Today's item is live.
  const stage = (n: number) => (n === NN_TODAY ? (allSigned ? 3 : tried ? 2 : 1) : sample.applied.includes(n) ? 3 : (sample.understood as number[]).includes(n) ? 2 : sample.taught.includes(n) ? 1 : 0);
  const modDone = (m: (typeof mods)[number]) => (m.day < TODAY ? true : m.play ? !!done[scenIndex(m.play)]?.signed : false);
  const modsDone = mods.filter(modDone).length;
  return { done, day4, stage, modDone, modsDone, applied: nn.items.filter((it) => stage(it.n) === 3).length, pct: Math.round((modsDone / mods.length) * 100), drill: done[scenIndex(pack.compliance.drill)] };
}

function RepHome({ name, results, declared, onOpen, onGo, progress }: { name: string; results: Results; declared: Signed; onOpen: (id: string) => void; onGo: (v: View) => void; progress: Progress }) {
  const p = useProgress(results), h = pack.areas.home, b = pack.board;
  const pass = passItems(progress), passN = pass.filter((x) => x.done).length;
  const place = [...b.week.rows.map((r) => r.eng), b.me.eng].sort((x, y) => y - x).indexOf(b.me.eng) + 1;
  // One short status line for each training area, from this session.
  const status: Record<string, string> = {
    plays: `${p.done.filter((d) => d?.signed).length} of ${pack.scenarios.length} signed off`,
    prep: `${progress.areas} of ${pack.areas.cases.length} case studies done`,
    rules: declared && p.drill?.signed ? "Complete" : declared || p.drill ? "In progress" : "Not started",
    modules: `Day ${TODAY} of ${pack.week.length} · ${p.pct}% signed off`,
    manual: `${pack.fieldmanual.sections.length} sections`,
    board: `You are #${place}`,
  };
  const signedPlays = p.done.filter((d) => d?.signed).length;
  // A ring on each area a rep can finish. The manual and the leaderboard have nothing to finish.
  const ring: Record<string, [number, number]> = {
    plays: [signedPlays, pack.scenarios.length],
    prep: [progress.areas, pack.areas.cases.length],
    rules: [(declared ? 1 : 0) + (p.drill?.signed ? 1 : 0), 2],
    modules: [p.modsDone, pack.modules.modules.length],
  };
  const phone = usePhone();
  if (phone) {
    const t = h.phone, R = t.rings;
    const next = pack.scenarios.find((_, i) => !p.done[i]?.signed) ?? pack.scenarios[0];
    // The same count as the Role plays row below, so the two never disagree.
    const rings: [string, number, number, View][] = [[R.declared, declared ? 1 : 0, 1, "rules"], [R.drill, p.drill?.signed ? 1 : 0, 1, "rules"], [R.plays, signedPlays, pack.scenarios.length, "plays"], [R.prep, progress.areas, pack.areas.cases.length, "prep"]];
    return (
      <div className="rr-ph" id="progress">
        <header className="rr-ph-hi">
          <h1>{t.hi} {name}</h1>
          <p>{t.day.replace("{d}", String(TODAY))}</p>
        </header>
        <section className="rr-ph-next">
          <img src={asset(`${next.art}/open.jpg`)} alt="" />
          <div>
            <p>{t.next}</p>
            <h2>{next.name}</h2>
            <span>{t.nextNote}</span>
            <button className="rr-btn teal" data-next={next.id} onClick={() => { unlock(); onOpen(next.id); }}>{t.start}</button>
          </div>
        </section>
        <section className="rr-ph-pass">
          <h2>{t.pass}<b>{t.passCount.replace("{n}", String(passN)).replace("{t}", String(pass.length))}</b></h2>
          <div>
            {rings.map(([label, v, of, to]) => (
              <button key={label} onClick={() => onGo(to)}>
                <Ring value={v} of={of} size={60} stroke={7}><b>{of === 1 ? (v ? "✓" : "") : `${v}/${of}`}</b></Ring>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>
        <h2 className="rr-ph-h">{t.more}</h2>
        <div className="rr-ph-rows" id="areas">
          {h.areas.map((a) => (
            <button key={a.to} data-area={a.to} onClick={() => onGo(a.to as View)}>
              <img src={asset(a.art)} alt="" />
              <span><b>{a.t}</b><i>{status[a.to]}</i></span>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
            </button>
          ))}
        </div>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    );
  }
  return (
    <>
      <section className="rr-home" id="progress">
        <div className="rr-wrap">
          <div className="rr-home-top">
            <div>
              <p className="rr-kicker">{h.kicker}</p>
              <h1>Welcome back, <em>{name}</em></h1>
            </div>
            <dl className="rr-chips">
              <div><dt>{h.chips.level}</dt><dd>{rankOf(progress)}</dd></div>
              <div><dt>{h.chips.pass}</dt><dd>{passN} of {pass.length}</dd></div>
            </dl>
          </div>
        </div>
      </section>
      <div className="rr-wrap rr-body">
        <div className="rr-h"><h2>{h.title}</h2><span>{h.lead}</span></div>
        <div className="rr-areagrid" id="areas">
          {h.areas.map((a) => (
            <button key={a.to} data-area={a.to} onClick={() => onGo(a.to as View)}>
              <span className="rr-areagrid-art"><img src={asset(a.art)} alt="" style={{ objectPosition: a.pos }} /></span>
              <span className="rr-areagrid-body">
                <span className="rr-areagrid-head">
                  <span><b>{a.t}</b><em>{a.what}</em></span>
                  {ring[a.to] && <Ring value={ring[a.to][0]} of={ring[a.to][1]} size={64} stroke={8}><b>{ring[a.to][0]}/{ring[a.to][1]}</b></Ring>}
                </span>
                <span>{a.p}</span>
                <i>{status[a.to]}</i>
              </span>
            </button>
          ))}
        </div>
        <FieldPass p={progress} />
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </>
  );
}

function RolePlays({ results, onOpen }: { results: Results; onOpen: (id: string) => void }) {
  const p = useProgress(results), t = pack.areas.plays;
  return (
    <>
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">{t.kicker}</p>
          <h1>{t.title}</h1>
          <p className="rr-lead">{t.lead}</p>
        </div>
      </section>
      <div className="rr-wrap rr-body">
        <div className="rr-how"><b>{pack.areas.stepsTitle}</b><ol className="rr-run dark">{t.steps.map((st, i) => <li key={st}><b>{i + 1}</b>{st}</li>)}</ol></div>
        <div className="rr-plays" id="plays">
          {pack.scenarios.map((s, i) => (
            <article key={s.id} className="rr-play">
              <div className="rr-play-art"><img src={asset(`${s.art}/${s.group === "compliance" ? "hesitate" : "open"}.jpg`)} alt="" />
                <span className="rr-tag miss">{s.group === "compliance" ? "Compliance" : `Case study · ${s.intel.place} · ${s.intel.items[0].v.split(".")[0]}`}</span></div>
              <div className="rr-play-body">
                <h3>{s.name}</h3>
                <p>{s.blurb}</p>
                <div className="rr-play-foot">
                  <button className={`rr-btn small ${p.done[i]?.signed ? "ghost" : ""}`} data-scen={s.id} onClick={() => { unlock(); onOpen(s.id); }}>{p.done[i] ? "Do it again" : "Start"}</button>
                  {p.done[i] && <span className={`rr-tag ${p.done[i]!.signed ? "good" : "miss"}`}>{p.done[i]!.signed ? "Signed off" : "Not yet"}</span>}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}

function Modules({ results, onOpen, onFm }: { results: Results; onOpen: (id: string) => void; onFm: (id: string) => void }) {
  const p = useProgress(results);
  const [mock, setMock] = useState("");
  const phone = usePhone();
  const [day, setDay] = useState(TODAY);
  const nn = pack.nonnegotiables, mods = pack.modules;
  const fmTitle = (id: string) => pack.fieldmanual.sections.find((x) => x.id === id)?.title ?? id;
  return (
    <>
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">{pack.client.programme} · {p.modsDone} of {mods.modules.length} signed off</p>
          <h1>Field week <em>modules</em></h1>
          <p className="rr-lead">Five days, eleven modules. Each one ends in a sign-off, and each links to the Field Manual sections behind it.</p>
        </div>
      </section>
      <div className="rr-wrap rr-body">
        {phone && (
          <div className="rr-daypick" role="radiogroup" aria-label="Day">
            {pack.week.map((d) => <button key={d.day} role="radio" aria-checked={day === d.day} className={day === d.day ? "on" : ""} onClick={() => setDay(d.day)}>Day {d.day}{d.day === TODAY && <i>Today</i>}</button>)}
          </div>
        )}
        {pack.week.filter((d) => !phone || d.day === day).map((d) => (
          <section key={d.day} className={`rr-day ${d.day === TODAY ? "now" : d.day > TODAY ? "later" : ""}`}>
            <div className="rr-day-art"><img src={asset((mods.art as Record<string, string>)[String(d.day)])} alt="" /><b>Day {d.day}{d.day === TODAY ? " · Today" : ""}</b></div>
            <div className="rr-day-body">
              <h2>{d.title}</h2>
              <p>{d.line}</p>
              <p className="rr-check"><strong>Before you move on:</strong> {d.check}</p>
              <ul>
                {mods.modules.filter((m) => m.day === d.day).map((m) => (
                  <li key={m.id}>
                    <span>{m.id}</span><strong>{m.title}</strong>
                    <i className={`rr-tag ${p.modDone(m) ? "good" : d.day === TODAY ? "miss" : "wait"}`}>{p.modDone(m) ? "Signed off" : d.day === TODAY ? "Open" : "Locked"}</i>
                    {m.fm.length > 0 && <div className="rr-fms">Field Manual {m.fm.map((id) => <button key={id} className="rr-fm" onClick={() => onFm(id)}>{id} {fmTitle(id)}</button>)}</div>}
                    {m.play
                      ? <button className="rr-btn small" onClick={() => { unlock(); onOpen(m.play); }}>Open the role play</button>
                      : d.day <= TODAY && <button className="rr-mock" onClick={() => setMock(mock === m.id ? "" : m.id)}>Open module</button>}
                    {mock === m.id && <p className="rr-ev">{mods.mock}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}

        <div className="rr-h"><h2>Non-negotiables sign-off</h2><span>{p.applied} of {nn.items.length} applied</span></div>
        <div className="rr-nn">
          <div className="rr-nn-head"><span /><span>{nn.intro}</span>{nn.stages.map((s) => <span key={s} title={s}>{s[0]}</span>)}</div>
          <ol>
            {nn.items.map((it) => (
              <li key={it.n} className={it.n === NN_TODAY ? "now" : ""}>
                <span>{String(it.n).padStart(2, "0")}</span>
                <span>{it.title}</span>
                {nn.stages.map((s, k) => <i key={s} className={`rr-pip ${p.stage(it.n) > k ? "on" : ""}`} role="img" aria-label={`${s}: ${p.stage(it.n) > k ? "yes" : "no"}`} />)}
              </li>
            ))}
          </ol>
        </div>
        <p className="rr-foot">T taught, U understood, A applied. Day four is live from your role plays. Days one to three are sample data.</p>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </>
  );
}

function Rules({ name, declared, onSign, result, onDrill }: { name: string; declared: Signed; onSign: (s: Signed) => void; result: ReturnType<typeof signedIn>[number]; onDrill: () => void }) {
  const c = pack.compliance;
  const [read, setRead] = useState<string[]>(declared ? c.rules.map((r) => r.id) : []);
  const [typed, setTyped] = useState("");
  const all = read.length === c.rules.length;
  const toggle = (id: string) => setRead((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));
  return (
    <>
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
            <div className="rr-h"><h2>1. Read each rule</h2><span>{read.length} of {c.rules.length}</span></div>
            {c.rules.map((r, i) => (
              <article key={r.id} className={`rr-rule ${read.includes(r.id) ? "on" : ""}`}>
                <span className="rr-num" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3>{r.rule}</h3>
                  <blockquote className="rr-quote">{r.quote}<cite>{pack.client.source}, module {r.module}</cite></blockquote>
                  {"never" in r && r.never && <p className="rr-never"><b>Never say</b>{r.never}</p>}
                  {"say" in r && r.say && <p className="rr-saythis"><b>Say</b>{r.say}</p>}
                </div>
                <button className="rr-tick" role="checkbox" aria-checked={read.includes(r.id)} aria-label={`Read: ${r.rule}`} disabled={!!declared} onClick={() => toggle(r.id)}>{read.includes(r.id) ? "Read" : "Mark read"}</button>
              </article>
            ))}
          </div>
          <div className="rr-col rr-sticky">
            <section className="rr-card" id="declare">
              <h2>2. Sign the declaration</h2>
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
              <h2>3. Hold them out loud</h2>
              {result && <span className={`rr-tag ${result.signed ? "good" : "miss"}`}>{result.signed ? "Passed" : "Not yet"}</span>}
              <p>A homeowner asks you three things that are not yours to answer. Show you can pass each one on.</p>
              <button className="rr-btn" id="drill" onClick={() => { unlock(); onDrill(); }}>{result ? "Do the spoken check again" : "Start the spoken check"}</button>
            </section>
          </div>
        </div>
        <p className="rr-foot">{c.gap}</p>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </>
  );
}

function Content({ name, edits, onSave }: { name: string; edits: Edits; onSave: (e: Edits) => void }) {
  const c = pack.client.content;
  const [draft, setDraft] = useState<Edits>({});
  const rounds = pack.scenarios.flatMap((sc) => sc.rounds.filter((r) => r.parts.length > 0).map((r) => ({ sc, r })));
  return (
    <>
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">{pack.client.source} · {Object.keys(edits).length} updated</p>
          <h1>{c.title.split(" ").slice(0, -1).join(" ")} <em>{c.title.split(" ").at(-1)}</em></h1>
          <p className="rr-lead">{c.lead}</p>
        </div>
      </section>
      <div className="rr-wrap rr-body">
        {pack.scenarios.map((sc) => (
          <div key={sc.id} className="rr-col">
            <div className="rr-h"><h2>{sc.name}</h2><span>{sc.group === "compliance" ? "Compliance" : `Day ${sc.day}`}</span></div>
            {rounds.filter((x) => x.sc === sc).map(({ r }) => {
              const value = draft[r.id] ?? edits[r.id] ?? r.manual, dirty = value.trim() !== (edits[r.id] ?? r.manual) && value.trim() !== "";
              return (
                <article key={r.id} className={`rr-edit ${edits[r.id] ? "on" : ""}`}>
                  <div>
                    <p className="rr-label">{r.kind} · module {r.source}{edits[r.id] && <span className="rr-tag good">{c.saved} {name}</span>}</p>
                    <p className="rr-her">The homeowner says: {r.objection}</p>
                    <p className="rr-label" style={{ marginTop: 8 }}>{c.field}</p>
                  </div>
                  <textarea data-round={r.id} aria-label={`The response to: ${r.kind}`} rows={3} value={value} onChange={(e) => setDraft({ ...draft, [r.id]: e.target.value })} />
                  <div className="rr-edit-foot">
                    <button className="rr-btn small" disabled={!dirty} onClick={() => { onSave({ ...edits, [r.id]: value.trim() }); setDraft(({ [r.id]: _, ...rest }) => rest); }}>Publish</button>
                    {edits[r.id] && <button className="rr-link dark" onClick={() => { onSave(Object.fromEntries(Object.entries(edits).filter(([k]) => k !== r.id))); setDraft(({ [r.id]: _, ...rest }) => rest); }}>Back to the manual's wording</button>}
                  </div>
                </article>
              );
            })}
          </div>
        ))}
        <p className="rr-foot">{c.note}</p>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </>
  );
}

function Manual({ focus }: { focus: string }) {
  const f = pack.fieldmanual;
  const phone = usePhone();
  const groupOf = (id: string) => f.groups.find((g) => id.startsWith(g.id))?.id ?? "";
  const [openG, setOpenG] = useState(() => (focus ? groupOf(focus) : ""));
  useEffect(() => { if (focus) { setOpenG(groupOf(focus)); window.setTimeout(() => document.getElementById(`fm-${focus}`)?.scrollIntoView({ block: "center" }), 60); } }, [focus]);
  return (
    <>
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">{pack.client.name} · {f.sections.length} sections</p>
          <h1>{f.title}</h1>
          <p className="rr-lead">{f.lead}</p>
        </div>
      </section>
      <div className="rr-wrap rr-body">
        <AskManual />
        {f.groups.map((g) => (
          <div key={g.id} className="rr-col">
            {phone
              ? <button className={`rr-fold ${openG === g.id ? "on" : ""}`} aria-expanded={openG === g.id} onClick={() => setOpenG(openG === g.id ? "" : g.id)}><b>{g.id}</b><span>{g.title}</span><i>{f.sections.filter((x) => x.id.startsWith(g.id)).length}</i></button>
              : <div className="rr-h"><h2>Section {g.id}: {g.title}</h2><span>{f.sections.filter((x) => x.id.startsWith(g.id)).length} sections</span></div>}
            {(!phone || openG === g.id) && <div className="rr-lib">
              {f.sections.filter((x) => x.id.startsWith(g.id)).map((x) => (
                <article key={x.id} id={`fm-${x.id}`} className={x.id === focus ? "hit" : ""}>
                  <b>{x.id}</b><h3>{clean(x.title)}</h3>
                  {x.summary && <p>{clean(x.summary)}</p>}
                </article>
              ))}
            </div>}
          </div>
        ))}
        <p className="rr-foot">{f.note}</p>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </>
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
      <h2>Ask the field week manual</h2>
      <form className="rr-ask" onSubmit={(e) => { e.preventDefault(); setAsked(q); }}>
        <input id="askq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What did they say?" autoComplete="off" />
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

function OwnerHome({ name, results, declared, onBoard }: { name: string; results: Results; declared: Signed; onBoard: () => void }) {
  // The same six people as the leaderboard's ladder, so the two pages add up to the same totals.
  const fb = pack.board, field = [...fb.week.rows, { rep: pack.client.demoRep, eng: fb.me.eng, comm: fb.me.comm }].sort((x, y) => y.eng - x.eng || y.comm - x.comm);
  const dollars = (n: number) => `$${n.toLocaleString("en-AU")}`;
  const s = pack.sample, rp = pack.scenarios[0];
  const live = useProgress(results), mods = pack.modules.modules, days = pack.week.map((w) => w.day);
  // One row per person: each module is done, open or locked. Sample reps are worked out from their day and day four result.
  type Seg = "done" | "open" | "locked";
  const sampleSeg = (r: (typeof s.cohort)[number], m: (typeof mods)[number]): Seg => (m.day < r.day || (m.day === r.day && r.day === TODAY && r.dayFour === "Signed off") ? "done" : m.day === r.day ? "open" : "locked");
  const people = [
    ...(name !== "Owner" || Object.keys(results).length ? [{ id: name === "Owner" ? "This session" : name, me: true, day: TODAY, tries: Object.keys(results).length, signed4: live.day4.every((x) => x.d?.signed), segs: mods.map((m): Seg => (live.modDone(m) ? "done" : m.day === TODAY ? "open" : "locked")) }] : []),
    ...s.cohort.map((r) => ({ id: r.id, me: false, day: r.day, tries: r.attempts, signed4: r.dayFour === "Signed off", segs: mods.map((m) => sampleSeg(r, m)) })),
  ];
  const pctOf = (segs: Seg[]) => Math.round((segs.filter((x) => x === "done").length / segs.length) * 100);
  const byDay = days.map((dd) => people.filter((pp) => mods.every((m, i) => m.day !== dd || pp.segs[i] === "done")).length);
  const maxTries = Math.max(1, ...people.map((pp) => pp.tries));
  const done = signedIn(results);
  const mine = done.flatMap((d, i) => (d ? [{ d, sc: pack.scenarios[i], st: results[pack.scenarios[i].id] }] : []));
  const drill = done[scenIndex(pack.compliance.drill)];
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
          <div><b>{people.length}</b><span>Reps in the field week</span></div>
          <div><b>{people.filter((pp) => pp.signed4).length}<small> of {people.length}</small></b><span>Signed off on day four</span></div>
          <div><b>{s.cohort.filter((r) => r.declaration === "Signed").length + (declared ? 1 : 0)}<small> of {people.length}</small></b><span>Compliance declarations signed</span></div>
          <div><b>{s.cohort.reduce((n, r) => n + r.caught, 0)}</b><span>Ruled-out lines caught in practice</span></div>
        </div>

        <div className="rr-h"><h2>Rep by rep</h2><span>Ready for the field, or what is in the way</span></div>
        <div className="rr-ready" id="ready">
          {mine.length > 0 && (
            <div className="live">
              <b>{name === "Owner" ? "This session" : name}</b>
              <span className={`rr-tag ${mine.every((x) => x.d.signed) ? "good" : "miss"}`}>{mine.every((x) => x.d.signed) ? "Signed off" : "Not yet"}</span>
              <p>{mine.map((x) => `${x.sc.name}: ${x.d.signed ? "signed off" : "not yet"}`).join(" · ")}</p>
              <a className="rr-link dark" href="#live">See their words</a>
            </div>
          )}
          {s.cohort.map((r) => {
            const blocks = [r.dayFour !== "Signed off" && "Day four role play not signed off", r.declaration !== "Signed" && "Declaration not signed", r.drill !== "Passed" && `Spoken check ${r.drill.toLowerCase()}`].filter(Boolean) as string[];
            const state = blocks.length ? "Blocked" : r.day >= pack.week.length ? "Ready" : "On track";
            return (
              <div key={r.id} className={blocks.length ? "stuck" : "ok"}>
                <b>{r.id}</b>
                <span className={`rr-tag ${blocks.length ? "miss" : "good"}`}>{state}</span>
                <p>{blocks.length ? blocks.join(" · ") : "Day four signed off, declaration signed, spoken check passed."}</p>
                <i>Day {r.day} of {pack.week.length} · {r.attempts} {r.attempts === 1 ? "try" : "tries"} on day four · {r.caught} caught</i>
              </div>
            );
          })}
        </div>

        <div className="rr-h"><h2>{fb.owner.title}</h2><span>{fb.owner.note.replace("{t}", String(fb.target.month))}</span></div>
        <div className="rr-field" id="field">
          {field.map((r, i) => (
            <div key={r.rep} className={i === 0 ? "top" : ""}>
              <Ring value={r.eng} of={fb.target.month} size={104} stroke={11} tone={i === 0 ? "gold" : "teal"}><b>{r.eng}</b><span>{fb.owner.signed}</span></Ring>
              <b>{r.rep}</b>
              <span>{dollars(r.comm)} {fb.owner.comm}</span>
            </div>
          ))}
          <div className="team">
            <p className="rr-label">{fb.owner.team}</p>
            <b>{field.reduce((n, r) => n + r.eng, 0)}<small> {fb.owner.signed}</small></b>
            <b>{dollars(field.reduce((n, r) => n + r.comm, 0))}<small> {fb.owner.comm}</small></b>
            <button className="rr-link dark" onClick={onBoard}>{fb.owner.cta}</button>
          </div>
        </div>

        {(mine.length > 0 || declared) && (
          <>
            <div className="rr-h" id="live"><h2>Live from this session</h2></div>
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
            <div className="rr-h"><h2>Progress through the field week</h2><span>{mods.length} modules, day one to day five</span></div>
            <div className="rr-people" id="people">
              <div className="rr-people-head" aria-hidden="true"><span />{days.map((dd) => <i key={dd} style={{ gridColumn: `span ${mods.filter((m) => m.day === dd).length}` }}>Day {dd}</i>)}<span /></div>
              {people.map((pp) => (
                <div key={pp.id} className={`rr-person ${pp.me ? "me" : ""}`}>
                  <span className="rr-who2"><b aria-hidden="true">{pp.id.replace("Rep ", "").slice(0, 1).toUpperCase()}</b>{pp.id}</span>
                  {pp.segs.map((sg, i) => <i key={i} className={sg} title={`${pp.id}: ${mods[i].id} ${mods[i].title}, ${sg === "done" ? "signed off" : sg}`} />)}
                  <strong>{pctOf(pp.segs)}%</strong>
                </div>
              ))}
              <p className="rr-legend"><i className="done" /> Signed off <i className="open" /> Open now <i className="locked" /> Locked</p>
            </div>
            <div className="rr-cols even rr-charts">
              <div className="rr-chart">
                <h3>Signed off by day</h3>
                <div className="rr-columns" role="img" aria-label={days.map((dd, i) => `Day ${dd}: ${byDay[i]} of ${people.length}`).join(", ")}>
                  {days.map((dd, i) => <div key={dd} title={`Day ${dd}: ${byDay[i]} of ${people.length} people signed off`}><b>{byDay[i]}</b><i style={{ height: `${(byDay[i] / people.length) * 100}%` }} /><span>Day {dd}</span></div>)}
                </div>
                <p className="rr-foot">People with every module of the day signed off, out of {people.length}.</p>
              </div>
              <div className="rr-chart">
                <h3>Role play tries on day four</h3>
                <div className="rr-tries">
                  {people.map((pp) => (
                    <div key={pp.id} title={`${pp.id}: ${pp.tries} ${pp.tries === 1 ? "try" : "tries"}, ${pp.signed4 ? "signed off" : "not signed off yet"}`}>
                      <span>{pp.id}</span><i>{Array.from({ length: maxTries }, (_, k) => <u key={k} className={k < pp.tries ? (pp.signed4 ? "done" : "open") : ""} />)}</i><b>{pp.tries}</b>
                    </div>
                  ))}
                </div>
                <p className="rr-legend"><i className="done" /> Signed off <i className="open" /> Not yet</p>
              </div>
            </div>
            <div className="rr-h"><h2>Compliance register</h2></div>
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
            <div className="rr-h"><h2>Where the intake slips on day four</h2></div>
            <div className="rr-bars">
              {s.slips.map((x) => (
                <div key={x.check}><span>{check(x.check)}</span><b>{x.count}</b><i style={{ width: `${(x.count / max) * 100}%` }} /></div>
              ))}
            </div>
            <p className="rr-foot">Count of role plays where the item was not yet shown.</p>
            <div className="rr-h"><h2>Wording caught in practice</h2></div>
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
