import { useEffect, useMemo, useState } from "react";
import { rebuild as pack } from "../../content/rebuildPack";
import { asset } from "../../content/text";
import { retry, signoff, start, type RpState } from "../../engine/roleplay/engine";
import { hush, unlock } from "../sound";
import { Brief, Door, SignOff } from "./Roleplay";
import "./rebuild.css";

type Role = "rep" | "owner";
type View = "land" | "login" | "home" | "brief" | "door" | "signoff";
type Results = Record<string, RpState>;
const TODAY = 4; // the day this mockup opens on
const NN_TODAY = 10; // the non-negotiable the day four role plays sign off

const Logo = () => <img className="rr-logo" src={asset("art/rebuild/logo-light.svg")} alt={pack.client.name} />;

export function RebuildApp() {
  const [view, setView] = useState<View>("land");
  const [user, setUser] = useState<{ name: string; role: Role } | null>(null);
  const [scen, setScen] = useState(0);
  const [state, setState] = useState<RpState>(() => start(pack.scenarios[0]));
  const [results, setResults] = useState<Results>({});
  const [run, setRun] = useState(0); // one door visit: a fresh mount each time
  const rp = pack.scenarios[scen];

  useEffect(() => { document.title = `${pack.client.programme} · ${pack.client.name}`; }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const open = (i: number) => { setScen(i); setView("brief"); };
  const begin = () => { setState(start(rp)); setRun((n) => n + 1); setView("door"); };
  const finish = (s: RpState) => { setResults((r) => ({ ...r, [rp.id]: s })); setView("signoff"); };

  if (view === "land") return <Landing onLogin={() => setView("login")} />;
  if (view === "login" || !user) return <Login onIn={(u) => { setUser(u); setView("home"); }} />;
  if (view === "brief") return <Brief rp={rp} onBack={() => setView("home")} onGo={begin} />;
  if (view === "door") return <Door key={run} rp={rp} state={state} setState={setState} onDone={finish} onQuit={() => { hush(); setView("home"); }} />;
  if (view === "signoff" && results[rp.id]) {
    return <SignOff rp={rp} state={results[rp.id]} onAgain={() => { unlock(); begin(); }} onHome={() => setView("home")}
      onRetry={(round) => { unlock(); setState(retry(results[rp.id], round, rp)); setRun((n) => n + 1); setView("door"); }} />;
  }

  return (
    <main className="rr">
      <header className="rr-bar">
        <div className="rr-wrap">
          <div className="rr-tab"><Logo /></div>
          <strong>{pack.client.programme}</strong>
          <span>{user.name} · {user.role === "rep" ? "Rep" : "Owner"}</span>
          <button onClick={() => { setUser(null); setView("land"); }}>Log out</button>
        </div>
      </header>
      {user.role === "rep" ? <RepHome name={user.name} results={results} onOpen={open} /> : <OwnerHome results={results} />}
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

function Login({ onIn }: { onIn: (u: { name: string; role: Role }) => void }) {
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("rep");
  return (
    <main className="rr rr-login">
      <form className="rr-login-form" onSubmit={(e) => { e.preventDefault(); unlock(); onIn({ name: name.trim() || (role === "rep" ? "New rep" : "Owner"), role }); }}>
        <div className="rr-tab"><Logo /></div>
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
            <button type="button" role="radio" aria-checked={role === "owner"} className={role === "owner" ? "on" : ""} onClick={() => setRole("owner")}>Owner<small>See the cohort</small></button>
          </div>
        </div>
        <button className="rr-btn" type="submit">Log in</button>
        <p className="rr-foot">{pack.client.loginNote}</p>
      </form>
      <div className="rr-login-art" aria-hidden="true">
        <img src={asset(`${pack.scenarios[0].art}/sceptical.jpg`)} alt="" />
        <p>{pack.client.loginArt}</p>
      </div>
    </main>
  );
}

const signedIn = (results: Results) => pack.scenarios.map((s) => (results[s.id] ? signoff(results[s.id], s) : null));

function RepHome({ name, results, onOpen }: { name: string; results: Results; onOpen: (i: number) => void }) {
  const done = signedIn(results);
  const today = pack.week.find((d) => d.day === TODAY)!;
  const nn = pack.nonnegotiables, sample = pack.sample.rep;
  const allSigned = done.every((d) => d?.signed), tried = done.some(Boolean);
  // Stage 0 is none, 1 taught, 2 understood, 3 applied. Earlier days are sample data. Today's item is live.
  const stage = (n: number) => (n === NN_TODAY ? (allSigned ? 3 : tried ? 2 : 1) : sample.applied.includes(n) ? 3 : (sample.understood as number[]).includes(n) ? 2 : sample.taught.includes(n) ? 1 : 0);
  return (
    <>
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">Day {TODAY} of {pack.week.length} · {today.title}</p>
          <h1>{name}, <em>your turn</em></h1>
          <p className="rr-lead">{today.line}</p>
        </div>
      </section>
      <div className="rr-wrap rr-body">
        <div className="rr-cols">
          <div className="rr-col">
            <p className="rr-label">Today's role plays</p>
            {pack.scenarios.map((s, i) => (
              <article key={s.id} className="rr-scen">
                <div className="rr-scen-art"><img src={asset(`${s.art}/open.jpg`)} alt="" /></div>
                <div>
                  <p className="rr-label">{s.who}{done[i] && <span className={`rr-tag ${done[i]!.signed ? "good" : "miss"}`}>{done[i]!.signed ? "Signed off" : "Not yet"}</span>}</p>
                  <h2>{s.name}</h2>
                  <p>{s.blurb}</p>
                  <button className="rr-btn" data-scen={s.id} onClick={() => { unlock(); onOpen(i); }}>{done[i] ? "Do it again" : "Start the role play"}</button>
                </div>
              </article>
            ))}
            <div className="rr-callout">
              <p className="rr-label">Before you move on</p>
              <p>{today.check}</p>
            </div>
            <p className="rr-label">Field week</p>
            <ol className="rr-days">
              {pack.week.map((d) => (
                <li key={d.day} className={d.day === TODAY ? "now" : ""}>
                  <span className="rr-num" aria-hidden="true">{d.day}</span>
                  <h3>{d.title}</h3>
                  <span className={`rr-tag ${d.day < TODAY ? "good" : d.day === TODAY ? "miss" : "wait"}`}>{d.day < TODAY ? "Done" : d.day === TODAY ? "Today" : "To come"}</span>
                  <p>{d.line}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="rr-col">
            <AskManual />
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
            <p className="rr-foot">T taught, U understood, A applied. Item {NN_TODAY} is live from your role plays. The rest is sample data.</p>
          </div>
        </div>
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

function OwnerHome({ results }: { results: Results }) {
  const s = pack.sample, rp = pack.scenarios[0];
  const done = signedIn(results);
  const mine = done.flatMap((d, i) => (d ? [{ d, sc: pack.scenarios[i], st: results[pack.scenarios[i].id] }] : []));
  const signed = s.cohort.filter((r) => r.dayFour === "Signed off").length;
  const max = Math.max(...s.slips.map((x) => x.count));
  const check = (id: string) => rp.checklist.find((c) => c.id === id)?.text ?? id;
  const avoid = (id: string) => rp.avoid.find((a) => a.id === id);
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
          <div><b>{s.cohort.reduce((n, r) => n + r.attempts, 0)}</b><span>Role plays this week</span></div>
          <div><b>{s.cohort.reduce((n, r) => n + r.caught, 0)}</b><span>Ruled-out lines caught in practice</span></div>
        </div>

        {mine.length > 0 && (
          <>
            <p className="rr-label">Live from this session</p>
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
                <p className="rr-foot">{st.log.length} things said. {d.won} of {d.rounds} objections kept open.</p>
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
                      <td><span className={`rr-tag ${r.dayFour === "Signed off" ? "good" : r.dayFour === "Not yet" ? "miss" : "wait"}`}>{r.dayFour}</span></td><td>{r.attempts}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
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
          <div className="rr-col">
            <p className="rr-label">Where the intake slips on day four</p>
            <div className="rr-bars">
              {s.slips.map((x) => (
                <div key={x.check}><span>{check(x.check)}</span><b>{x.count}</b><i style={{ width: `${(x.count / max) * 100}%` }} /></div>
              ))}
            </div>
            <p className="rr-foot">Count of role plays where the item was not yet shown.</p>
          </div>
        </div>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </>
  );
}
