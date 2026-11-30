import { useEffect, useMemo, useRef, useState } from "react";
import { rebuild as pack } from "../../content/rebuildPack";
import { asset, clean } from "../../content/text";
import { classify, reduce, signoff, start, type RpState } from "../../engine/roleplay/engine";
import type { Reaction } from "../../engine/types";
import { Donor } from "../Donor";
import { hush, setVoiceDir, speak, unlock, warm } from "../sound";
import "./rebuild.css";

const rp = pack.roleplay;
const ART = asset("art/rebuild/homeowner1");
setVoiceDir("voice/rebuild/homeowner1");

function makeRecognition(): any {
  const w = window as any;
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!C) return null;
  try { return new C(); } catch { return null; }
}

function Logo() {
  return <img className="rr-logo" src={asset("art/rebuild/logo-light.svg")} alt={pack.client.name} />;
}

export function RebuildApp() {
  const [view, setView] = useState<"home" | "brief" | "door" | "signoff">("home");
  const [state, setState] = useState<RpState>(() => start(rp));
  const [last, setLast] = useState<RpState | null>(null);

  useEffect(() => { document.title = `${pack.client.title} · ${pack.client.name}`; }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);
  const begin = () => { setState(start(rp)); setView("door"); };

  if (view === "brief") {
    return (
      <main className="rr">
        <Top onBack={() => setView("home")} label={`Day ${rp.day} · Module ${rp.module}`} />
        <section className="rr-band">
          <p className="rr-kicker">Role play with a homeowner</p>
          <h1>The first <em>no</em></h1>
          <p className="rr-lead">{clean(rp.pull)}</p>
        </section>
        <div className="rr-body">
          <p className="rr-label">Four steps for every objection</p>
          {rp.steps.map((s) => (
            <article key={s.n} className="rr-card">
              <span className="rr-num" aria-hidden="true">{s.n}</span>
              <h2>{s.name}</h2>
              <p>{clean(s.text)}</p>
            </article>
          ))}
          <div className="rr-callout">
            <p className="rr-label">How this works</p>
            <p>She will give you three objections. Answer each one out loud, in your own words or the manual's. She answers back. At the end you are signed off against the day four checklist, or you are not yet.</p>
          </div>
          <button className="rr-btn" onClick={() => { unlock(); void warm(); begin(); }}>Go to the door</button>
          <p className="rr-foot">{pack.client.source}, module {rp.module}.</p>
        </div>
      </main>
    );
  }

  if (view === "door") return <Door state={state} setState={setState} onDone={(s) => { setLast(s); setView("signoff"); }} onQuit={() => { hush(); setView("home"); }} />;
  if (view === "signoff" && last) return <SignOff state={last} onAgain={() => { unlock(); begin(); }} onHome={() => setView("home")} />;

  const done = last ? signoff(last, rp) : null;
  return (
    <main className="rr">
      <section className="rr-band hero">
        <div className="rr-tab"><Logo /></div>
        <p className="rr-kicker">{pack.client.programme}</p>
        <h1>Field <em>week</em></h1>
        <p className="rr-lead">Each day ends with a check: show your trainer you can do it. Here the check is a conversation you have out loud.</p>
      </section>
      <div className="rr-body">
        <p className="rr-draft">{pack.client.draftLabel}</p>
        <ol className="rr-days">
          {pack.week.map((d) => (
            <li key={d.day} className={d.open ? "open" : "locked"}>
              <span className="rr-num" aria-hidden="true">{d.day}</span>
              <div>
                <p className="rr-label">Day {d.day}{d.open && done ? (done.signed ? " · Signed off" : " · Not yet") : ""}</p>
                <h2>{d.title}</h2>
                <p>{d.line}</p>
                <p className="rr-check"><strong>Before you move on:</strong> {d.check}</p>
                {d.open
                  ? <button className="rr-btn" onClick={() => { unlock(); setView("brief"); }}>{done ? "Do the role play again" : "Start the role play"}</button>
                  : <p className="rr-lock">Role play to come</p>}
              </div>
            </li>
          ))}
        </ol>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </main>
  );
}

function Top({ onBack, label }: { onBack: () => void; label: string }) {
  return (
    <header className="rr-top">
      <button onClick={onBack} aria-label="Back to the field week">Back</button>
      <span>{label}</span>
    </header>
  );
}

function Door({ state, setState, onDone, onQuit }: { state: RpState; setState: (s: RpState) => void; onDone: (s: RpState) => void; onQuit: () => void }) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState("");
  const [help, setHelp] = useState(false);
  const [caption, setCaption] = useState("");
  const [reaction, setReaction] = useState<Reaction>("open");
  const [busy, setBusy] = useState(true);
  const rec = useRef<any>(null);
  const canListen = useRef(!!makeRecognition()).current;
  const round = rp.rounds[Math.min(state.round, rp.rounds.length - 1)];
  const lastSaid = state.log.at(-1);

  // She speaks: the caption shows and her recorded voice plays. Then the rep can answer.
  const sheSays = (lines: string[], r: Reaction, then?: () => void) => {
    setBusy(true); setReaction(r);
    window.setTimeout(() => {
      setCaption(lines.join(" "));
      void speak(lines);
      window.setTimeout(() => { setBusy(false); then?.(); }, 900 + lines.join(" ").length * 38);
    }, 600);
  };
  useEffect(() => { sheSays([rp.rounds[0].objection], "hesitate"); return hush; }, []); // eslint-disable-line

  const send = (line: string) => {
    const t = line.trim();
    if (!t || busy || state.over) return;
    unlock(); setText(""); setHelp(false); setNote("");
    const next = reduce(state, t, classify(t, rp), rp);
    setState(next);
    const said = next.log.at(-1)!;
    const moved = next.round !== state.round;
    if (next.over) { sheSays([said.reply], said.reaction, () => window.setTimeout(() => onDone(next), 900)); return; }
    // After her reply to this objection, she raises the next one.
    sheSays([said.reply], said.reaction, moved ? () => sheSays([rp.rounds[next.round].objection], "hesitate") : undefined);
  };

  const toggleMic = () => {
    if (listening) { rec.current?.stop(); return; }
    unlock(); hush();
    const r = makeRecognition();
    if (!r) return;
    rec.current = r;
    r.lang = "en-AU"; r.interimResults = true; r.continuous = false;
    let finalText = "";
    r.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript; else interim += e.results[i][0].transcript;
      }
      setText(finalText + interim);
    };
    r.onerror = (e: any) => setNote(e?.error === "not-allowed" ? "The microphone is blocked. Type instead." : "Nothing heard. Try again, or type.");
    r.onend = () => { setListening(false); if (finalText.trim()) send(finalText); };
    setNote(""); setListening(true);
    try { r.start(); } catch { setListening(false); }
  };

  return (
    <main className="door rr-door">
      <Donor reaction={reaction} approach={null} base={ART} />
      <div className="rr-doortop">
        <button onClick={onQuit}>Leave</button>
        <span>Objection {Math.min(state.round + 1, rp.rounds.length)} of {rp.rounds.length} · {round.kind}</span>
      </div>
      <div className="rr-sheet">
        <p className="rr-cap" aria-live="polite">{caption || "…"}</p>
        {lastSaid && !busy && <p className="rr-you">You: {lastSaid.text}</p>}
        {state.log.length === 0 && <p className="rr-scene">{rp.scene}</p>}
        {help && (
          <div className="rr-help">
            <p className="rr-label">The manual's words, module {round.source}</p>
            <p>{round.manual}</p>
          </div>
        )}
        <form className="rr-say" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          {canListen && (
            <button type="button" className={`rr-mic ${listening ? "live" : ""}`} onClick={toggleMic} disabled={busy} aria-label={listening ? "Stop listening" : "Speak"}>
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12h-2Z" fill="currentColor" /></svg>
            </button>
          )}
          <input id="say" value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? "Listening…" : canListen ? "Tap the mic and say it, or type" : "Type what you would say"} autoComplete="off" enterKeyHint="send" disabled={busy} />
          <button type="submit" className="rr-send" disabled={busy || !text.trim()}>Say it</button>
        </form>
        {note && <p className="rr-scene">{note}</p>}
        <button className="rr-link" onClick={() => setHelp(!help)}>{help ? "Hide the manual's words" : "Stuck? See the manual's words"}</button>
      </div>
    </main>
  );
}

function SignOff({ state, onAgain, onHome }: { state: RpState; onAgain: () => void; onHome: () => void }) {
  const s = useMemo(() => signoff(state, rp), [state]);
  return (
    <main className="rr">
      <Top onBack={onHome} label={`Day ${rp.day} · Sign-off`} />
      <section className="rr-band">
        <p className="rr-kicker">Handling the first objection · {s.won} of {s.rounds} kept open</p>
        <h1>{s.signed ? <><em>Signed</em> off</> : <>Not <em>yet</em></>}</h1>
        <p className="rr-lead">{s.signed ? "You showed every item your trainer checks on day four." : "You move on once you have shown your trainer every item."}</p>
      </section>
      <div className="rr-body">
        <p className="rr-label">End of day four checklist</p>
        <div className="rr-table">
          {s.checks.map((c) => (
            <div key={c.id} className="rr-row">
              <strong>{c.text}</strong>
              <span className={`rr-tag ${c.state === "shown" ? "good" : c.state === "not_yet" ? "miss" : "wait"}`}>{c.state === "shown" ? "Shown" : c.state === "not_yet" ? "Not yet" : "Not tested"}</span>
              {c.evidence.map((e, i) => <p key={i} className="rr-ev">You said: "{e}"</p>)}
              {c.state === "not_tested" && <p className="rr-ev">Nobody gave you a genuine no in this role play.</p>}
            </div>
          ))}
        </div>

        {s.avoided.length > 0 && (
          <>
            <p className="rr-label">What to avoid</p>
            {s.avoided.map((a, i) => (
              <div key={i} className="rr-callout warn">
                <p><strong>{a.label}.</strong> Module {a.source}.</p>
                <p className="rr-ev">You said: "{a.text}"</p>
              </div>
            ))}
          </>
        )}

        <p className="rr-label">The conversation</p>
        {rp.rounds.map((r, i) => (
          <article key={r.id} className="rr-card">
            <span className="rr-num" aria-hidden="true">{i + 1}</span>
            <p className="rr-label">{r.kind} <span className={`rr-tag ${state.rounds[i].won ? "good" : "miss"}`}>{state.rounds[i].won ? "Kept open" : "Lost"}</span></p>
            <p className="rr-her">She said: {r.objection}</p>
            {state.log.filter((l) => l.round === i).map((l, k) => (
              <div key={k} className="rr-turn">
                <p>You: {l.text}</p>
                <p className="rr-her">Her: {l.reply}</p>
              </div>
            ))}
            <blockquote className="rr-quote">{r.manual}<cite>{pack.client.source}, module {r.source}</cite></blockquote>
          </article>
        ))}

        <div className="rr-callout">
          <p className="rr-label">Remember</p>
          <p>{rp.remember}</p>
        </div>
        <p className="rr-label">What your trainer sees</p>
        <div className="rr-table">
          <div className="rr-row"><strong>10 Handling the first objection</strong><span className={`rr-tag ${s.signed ? "good" : "wait"}`}>{s.signed ? "Applied" : "Taught"}</span>
            <p className="rr-ev">{s.signed ? "Signed off from this role play, with the words above as the record." : `Not yet: ${s.checks.filter((c) => c.state === "not_yet").map((c) => c.text.toLowerCase()).join("; ") || "used wording to avoid"}.`}</p>
          </div>
        </div>
        <button className="rr-btn" onClick={onAgain}>Do the role play again</button>
        <button className="rr-btn ghost" onClick={onHome}>Back to the field week</button>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </main>
  );
}
