import { useEffect, useMemo, useRef, useState } from "react";
import { rebuild as pack, type Scenario } from "../../content/rebuildPack";
import { asset, clean } from "../../content/text";
import { classify, coachNote, optionsFor, reduce, signoff, skipRound, type Round, type RpState } from "../../engine/roleplay/engine";
import type { Reaction } from "../../engine/types";
import { hush, setVoiceDir, speak, unlock, warm } from "../sound";
import { aiOn, classifyAI } from "./ai";

const POSES = ["open", "hesitate", "folded", "sceptical", "lean", "happy"] as const;
const poseOf = (r: Reaction) => ((POSES as readonly string[]).includes(r) ? r : "open");

function makeRecognition(): any {
  const w = window as any;
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!C) return null;
  try { return new C(); } catch { return null; }
}

export function Top({ onBack, label }: { onBack: () => void; label: string }) {
  return (
    <header className="rr-top">
      <div className="rr-wrap">
        <button onClick={onBack} aria-label="Back to the dashboard">Dashboard</button>
        <span>{label}</span>
      </div>
    </header>
  );
}

/** The homeowner: one drawing per reaction, cross-faded. */
function Stage({ base, pose }: { base: string; pose: string }) {
  return (
    <div className="rr-stage" aria-hidden="true">
      {POSES.map((p) => <img key={p} src={`${base}/${p}.jpg`} alt="" className={p === pose ? "on" : ""} />)}
    </div>
  );
}

export type Edits = Record<string, string>;

export type Level = 1 | 2 | 3;

export function Brief({ rp, edits, level, setLevel, onBack, onGo }: { rp: Scenario; edits: Edits; level: Level; setLevel: (l: Level) => void; onBack: () => void; onGo: () => void }) {
  useEffect(() => { setVoiceDir(rp.voice); void warm(); }, [rp]);
  return (
    <main className="rr">
      <Top onBack={onBack} label={rp.group === "compliance" ? "Onboarding compliance" : `Day ${rp.day} · Module ${rp.module}`} />
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">Role play · {rp.who}</p>
          <h1>{rp.name}</h1>
          <p className="rr-lead">{rp.group === "compliance" ? rp.blurb : clean(rp.pull)}</p>
          <p className="rr-kicker" style={{ marginTop: 10 }}>{rp.levels.title}</p>
          <div className="rr-levels" role="radiogroup" aria-label={rp.levels.title}>
            {rp.levels.items.map((l) => (
              <button key={l.n} role="radio" aria-checked={level === l.n} className={level === l.n ? "on" : ""} onClick={() => setLevel(l.n as Level)}>
                <b>Level {l.n} · {l.name}</b><i>{l.who}</i><span>{l.p}</span>
              </button>
            ))}
          </div>
          <button className="rr-btn teal rr-go" onClick={() => { unlock(); onGo(); }}>Go to the door <span aria-hidden="true">→</span></button>
        </div>
      </section>
      <div className="rr-wrap rr-body">
        <div className="rr-cols">
          <div className="rr-col">
            {rp.group === "compliance" ? (
              <>
                <div className="rr-h"><h2>What the manual gives you to say</h2></div>
                {rp.rounds.map((r, i) => (
                  <article key={r.id} className="rr-card num">
                    <span className="rr-num" aria-hidden="true">{i + 1}</span>
                    <h3>{r.kind}</h3>
                    <Anatomy r={r} edited={edits[r.id]} />
                  </article>
                ))}
              </>
            ) : (
              <>
                <div className="rr-h"><h2>Four steps for every objection</h2></div>
                {rp.steps.map((s) => (
                  <article key={s.n} className="rr-card num">
                    <span className="rr-num" aria-hidden="true">{s.n}</span>
                    <h3>{s.name}</h3>
                    <p>{clean(s.text)}</p>
                  </article>
                ))}
              </>
            )}
          </div>
          <div className="rr-col">
            {rp.group !== "compliance" && (
              <>
                <div className="rr-h"><h2>{rp.learn.title}</h2></div>
                <p className="rr-ev">{rp.learn.lead}</p>
                {rp.learn.items.map((it) => (
                  <div key={it.h} className="rr-learn"><h3>{it.h}</h3><p>{clean(it.quote)}</p><p className="rr-src">{it.src}</p></div>
                ))}
              </>
            )}
            <div className="rr-callout">
              <p className="rr-label">How this works</p>
              <p>{rp.they} gives you {rp.rounds.filter((r) => r.objection).length} {rp.group === "compliance" ? "questions" : "objections"}. Answer each one out loud, in your own words or the manual's. {rp.they} answers back and reacts.</p>
              <p>At the end each item on the checklist is shown, or it is not yet. Your own words are the record.</p>
            </div>
            <div className="rr-callout warn">
              <p className="rr-label">Where you are</p>
              <p>{rp.scene}</p>
            </div>
            <button className="rr-btn teal rr-go wide" onClick={() => { unlock(); onGo(); }}>Go to the door <span aria-hidden="true">→</span></button>
            <p className="rr-foot">{pack.client.source}, module {rp.module}.</p>
          </div>
        </div>
      </div>
    </main>
  );
}

export function Door({ rp, name, level, edits, state, setState, onDone, onQuit }: { rp: Scenario; name: string; level: Level; edits: Edits; state: RpState; setState: (s: RpState) => void; onDone: (s: RpState) => void; onQuit: () => void }) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState("");
  const [help, setHelp] = useState(false);
  const [caption, setCaption] = useState("");
  const [reaction, setReaction] = useState<Reaction>("open");
  const [busy, setBusy] = useState(true);
  const [first] = useState(state.round);
  const [smart, setSmart] = useState(aiOn); // the AI has answered at least once on this site
  const [missed, setMissed] = useState(0); // answers in a row that were not understood
  const [own, setOwn] = useState(false); // a guided rep who chooses to say it their own way
  // The lead-up: the conversation so far, one beat at a time. -1 means it is over (or this is a retry).
  const [beat, setBeat] = useState(state.single || !rp.leadup.length ? -1 : 0);
  const raise = () => theySay([rp.rounds[first].objection || rp.rounds[Math.max(first - 1, 0)].win], "hesitate");
  const rec = useRef<any>(null);
  const canListen = useRef(!!makeRecognition()).current;
  const at = Math.min(state.round, rp.rounds.length - 1);
  const round: Round = rp.rounds[at];
  const lastSaid = state.log.at(-1);
  const total = rp.rounds.length;

  // The homeowner speaks: the caption shows and the recorded voice plays. Then the rep can answer.
  const theySay = (lines: string[], r: Reaction, then?: () => void) => {
    setBusy(true); setReaction(r);
    window.setTimeout(() => {
      setCaption(lines.join(" "));
      void speak(lines);
      window.setTimeout(() => { setBusy(false); then?.(); }, 900 + lines.join(" ").length * 38);
    }, 600);
  };
  useEffect(() => {
    setVoiceDir(rp.voice);
    // An objection with no words of its own follows straight on from the line before it.
    if (beat >= 0) { setReaction((rp.leadup[0].pose as Reaction) ?? "open"); if (rp.leadup[0].they) void speak([rp.leadup[0].they]); } else raise();
    return hush;
  }, []); // eslint-disable-line

  const send = async (line: string, tapped = false) => {
    const t = line.trim();
    if (!t || busy || state.over) return;
    unlock(); setText(""); setHelp(false); setNote(""); setBusy(true);
    // A tapped answer is known. Spoken or typed words go to the AI first, then to the scripted matcher if it cannot answer.
    const heard = (tapped ? null : await classifyAI(rp.id, at, t)) ?? classify(t, rp);
    setSmart(aiOn);
    const next = reduce(state, t, heard, rp);
    setState(next);
    const said = next.log.at(-1)!;
    setMissed(said.unclear ? missed + 1 : 0);
    if (next.over) { theySay(said.lines, said.reaction, () => window.setTimeout(() => onDone(next), 900)); return; }
    const raise = next.round !== state.round ? rp.rounds[next.round].objection : "";
    theySay(said.lines, said.reaction, raise ? () => theySay([raise], "hesitate") : undefined);
  };

  // The way out: move past this objection, or stop and go to the sign-off.
  const skip = () => {
    if (busy) return;
    unlock(); hush(); setMissed(0); setHelp(false);
    const next = skipRound(state, rp);
    setState(next);
    if (next.over) { onDone(next); return; }
    theySay([rp.rounds[next.round].objection || round.repeat], "hesitate");
  };
  const endHere = () => { hush(); const next = { ...state, over: true }; setState(next); onDone(next); };
  const typing = level > 1 || own;
  const choices = !busy && !state.over && ((level === 1 && !own) || missed >= 2) ? optionsFor(state, rp) : [];

  // After a miss: name the next step the rep has not used yet, with words the manual gives for it.
  const nudge = (() => {
    if (missed < 1 || busy) return "";
    if (rp.group === "compliance" || round.genuine) return rp.levels.hintPlain;
    const r = state.rounds[at];
    const st = rp.steps.find((x) => (x.id === "reclose" ? r.closes.length === 0 : !r.done.includes(x.id)));
    const line = rp.alts.groups.find((g) => g.step === st?.name)?.lines[0];
    return st && line ? rp.levels.hint.replace("{step}", st.name).replace("{line}", `"${clean(line)}"`) : rp.levels.hintPlain;
  })();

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
    r.onend = () => { setListening(false); if (finalText.trim()) void send(finalText); };
    setNote(""); setListening(true);
    try { r.start(); } catch { setListening(false); }
  };

  return (
    <main className="rr rr-door">
      <Stage base={asset(rp.art)} pose={poseOf(reaction)} />
      <div className="rr-doortop">
        <button onClick={onQuit}>Leave</button>
        {smart && <i className="rr-ai" title="Your words are understood by AI">AI listening</i>}
        <span>{beat >= 0 ? rp.name : state.single ? "Again" : `${rp.group === "compliance" ? "Question" : "Objection"} ${at + 1} of ${total}`} · {round.kind}</span>
      </div>
      <div className="rr-sheet">
        <div className="rr-log" aria-hidden="true">
          {state.log.slice(-4).flatMap((l, i) => [<p key={`m${i}`} className="me">You: {l.text}</p>, <p key={`t${i}`}>{rp.they}: {l.reply}</p>])}
        </div>
        {beat >= 0 ? (
          <div className="rr-lead-up">
            <p className="rr-who">{rp.leadupLabels.title} · {beat + 1} of {rp.leadup.length} · {rp.leadup[beat].stage}</p>
            <p className="rr-yousaid"><b>You</b>{clean(rp.leadup[beat].you.replace("{name}", name))}<i>Module {rp.leadup[beat].src}</i></p>
            {rp.leadup[beat].they && <p className="rr-cap">{rp.leadup[beat].they}</p>}
            <div className="rr-lead-foot">
              <button className="rr-btn teal" id="beat" onClick={() => {
                unlock();
                if (beat + 1 < rp.leadup.length) { const nx = rp.leadup[beat + 1]; setBeat(beat + 1); setReaction((nx.they ? nx.pose : rp.leadup[beat].pose) as Reaction); if (nx.they) void speak([nx.they]); else hush(); }
                else { setBeat(-1); raise(); }
              }}>{beat + 1 < rp.leadup.length ? rp.leadupLabels.next : rp.leadupLabels.last} <span aria-hidden="true">→</span></button>
              <button className="rr-link" id="skip" onClick={() => { unlock(); setBeat(-1); raise(); }}>{rp.leadupLabels.skip}</button>
            </div>
          </div>
        ) : (<>
        {level < 3 && rp.group !== "compliance" && !round.genuine && (
          <ol className="rr-move" aria-label={rp.leadupLabels.move}>
            <li className="h">{rp.leadupLabels.move}</li>
            {rp.steps.map((st) => {
              const r = state.rounds[at];
              const did = st.id === "reclose" ? r.closes.length > 0 : r.done.includes(st.id);
              return <li key={st.id} className={did ? "on" : ""}>{st.n} {st.name}</li>;
            })}
          </ol>
        )}
        <p className="rr-who">{rp.who}</p>
        <p className="rr-cap" aria-live="polite">{caption || "…"}</p>
        {lastSaid && !busy && <p className="rr-you">You: {lastSaid.text}</p>}
        {state.log.length === 0 && <p className="rr-scene">{rp.scene}</p>}
        {help && (
          <div className="rr-help">
            <p className="rr-label">The manual's words, module {round.source}</p>
            {edits[round.id] ? <p>{edits[round.id]}</p> : round.parts?.length
              ? <ol className="rr-parts">{round.parts.map((p, i) => <li key={i}><b>{p.step}</b><span>{p.text}</span></li>)}</ol>
              : <p>{round.manual}</p>}
            <p className="rr-src">{rp.alts.note}</p>
            {rp.group !== "compliance" && !round.genuine && (
              <details>
                <summary>{rp.alts.title}</summary>
                {rp.alts.groups.map((g) => <p key={g.step}><b>{g.step}:</b> {g.lines.map((l) => `"${clean(l)}"`).join(" or ")}</p>)}
              </details>
            )}
          </div>
        )}
        {nudge && <p className="rr-nudge" id="nudge">{nudge}</p>}
        {choices.length > 0 && (
          <div className="rr-opts" id="opts">
            <p className="rr-label">{missed >= 2 ? rp.levels.stuck : rp.levels.pick}</p>
            {choices.map((o) => <button key={o.text} onClick={() => void send(o.text, true)}>{o.text}</button>)}
          </div>
        )}
        {typing && <form className="rr-say" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
          {canListen && (
            <button type="button" className={`rr-mic ${listening ? "live" : ""}`} onClick={toggleMic} disabled={busy} aria-label={listening ? "Stop listening" : "Speak"}>
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12h-2Z" fill="currentColor" /></svg>
            </button>
          )}
          <input id="say" value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? "Listening…" : canListen ? "Tap the mic and say it, or type" : "Type what you would say"} autoComplete="off" enterKeyHint="send" disabled={busy} />
          <button type="submit" className="rr-send" disabled={busy || !text.trim()}>Say it</button>
        </form>}
        {note && <p className="rr-scene">{note}</p>}
        <div className="rr-outs">
          {level === 2 && <button className="rr-link" onClick={() => setHelp(!help)}>{help ? "Hide the manual's words" : "Stuck? See the manual's words"}</button>}
          {level === 1 && <button className="rr-link" onClick={() => setOwn(!own)}>{own ? "Show me the answers" : rp.levels.type}</button>}
          <button className="rr-link" id="skipround" onClick={skip} disabled={busy}>{rp.levels.skip}</button>
          <button className="rr-link" id="endhere" onClick={endHere}>{rp.levels.end}</button>
        </div>
        </>)}
      </div>
    </main>
  );
}

/** The teaching layer for one objection: what is really going on, the manual's response part by part, and why it works. */
function Anatomy({ r, edited }: { r: Round; edited?: string }) {
  return (
    <div className="rr-anat">
      {r.real && <div><p className="rr-label">What is really going on</p><p>{clean(r.real.quote)}</p><p className="rr-src">{r.real.src}</p></div>}
      <div>
        <p className="rr-label">The manual's response{edited ? <span className="rr-tag good">Updated wording</span> : r.parts?.length ? ", part by part" : ""}</p>
        {edited ? <p>{edited}</p> : r.parts?.length
          ? <ol className="rr-parts">{r.parts.map((p, i) => <li key={i}><b>{p.step}</b><span>{p.text}</span></li>)}</ol>
          : <p>{r.manual}</p>}
        <p className="rr-src">{pack.client.source}, module {r.source}</p>
      </div>
      {r.why && <div><p className="rr-label">Why it works</p><p>{clean(r.why.quote)}</p><p className="rr-src">{r.why.src}</p></div>}
    </div>
  );
}

const TAG = { shown: ["good", "Shown"], not_yet: ["miss", "Not yet"], not_tested: ["wait", "Not tested"] } as const;

export function SignOff({ rp, edits, state, onAgain, onRetry, onHome }: { rp: Scenario; edits: Edits; state: RpState; onAgain: () => void; onRetry: (round: number) => void; onHome: () => void }) {
  const s = useMemo(() => signoff(state, rp), [state, rp]);
  const coach = useMemo(() => coachNote(state, rp), [state, rp]);
  const label = (id: string) => rp.actions.find((a) => a.id === id)?.label ?? rp.avoid.find((a) => a.id === id)?.label ?? id;
  return (
    <main className="rr">
      <Top onBack={onHome} label={rp.group === "compliance" ? "Onboarding compliance · Sign-off" : `Day ${rp.day} · Sign-off`} />
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">{rp.name} · {s.won} of {s.rounds} {rp.group === "compliance" ? "held" : "kept open"}</p>
          <h1>{s.signed ? <><em>Signed</em> off</> : <>Not <em>yet</em></>}</h1>
          <p className="rr-lead">{s.signed ? "You showed every item this role play tests." : "You move on once you have shown your trainer every item."}</p>
        </div>
      </section>
      <div className="rr-wrap rr-body">
        <div className="rr-cols even">
          <div className="rr-col">
            <div className="rr-callout" id="coach">
              <p className="rr-label">Coach note</p>
              {coach.map((c, i) => <p key={i}>{c}</p>)}
              <p className="rr-foot">Written from what you said and the manual's own wording. Nothing else.</p>
            </div>

            <div className="rr-h"><h2>{rp.checklistTitle}</h2></div>
            <div className="rr-table">
              {s.checks.map((c) => (
                <div key={c.id} className="rr-row">
                  <strong>{c.text}</strong>
                  <span className={`rr-tag ${TAG[c.state][0]}`}>{TAG[c.state][1]}</span>
                  {c.evidence.map((e, i) => <p key={i} className="rr-ev">You said: "{e}"</p>)}
                  {c.state === "not_tested" && <p className="rr-ev">This role play does not test it.</p>}
                </div>
              ))}
            </div>

            {s.avoided.length > 0 && (
              <>
                <div className="rr-h"><h2>What to avoid</h2></div>
                {s.avoided.map((a, i) => (
                  <div key={i} className="rr-callout warn">
                    <p><strong>{a.label}.</strong> Module {a.source}.</p>
                    <p className="rr-ev">You said: "{a.text}"</p>
                  </div>
                ))}
              </>
            )}

            <div className="rr-h"><h2>What your trainer sees</h2></div>
            <div className="rr-table">
              <div className="rr-row"><strong>{rp.record}</strong><span className={`rr-tag ${s.signed ? "good" : "wait"}`}>{s.signed ? (rp.signs ? "Applied" : "Passed") : rp.signs ? "Taught" : "Not yet"}</span>
                <p className="rr-ev">{s.signed ? "Signed off from this role play, with the words on this page as the record." : `Not yet: ${s.checks.filter((c) => c.state === "not_yet").map((c) => c.text.toLowerCase()).join("; ") || "used wording to avoid"}.`}</p>
              </div>
            </div>
          </div>

          <div className="rr-col">
            <div className="rr-h"><h2>The conversation</h2></div>
            {rp.rounds.map((r, i) => (
              <article key={r.id} className="rr-card num">
                <span className="rr-num" aria-hidden="true">{i + 1}</span>
                <p className="rr-label">{r.kind} <span className={`rr-tag ${state.rounds[i].won ? "good" : state.rounds[i].turns ? "miss" : "wait"}`}>{state.rounds[i].won ? ("genuine" in r && r.genuine ? "Left well" : rp.group === "compliance" ? "Held" : "Kept open") : state.rounds[i].turns ? "Lost" : "Not reached"}</span></p>
                {r.objection && <p className="rr-her">{rp.they} said: {r.objection}</p>}
                {state.log.filter((l) => l.round === i).map((l, k) => (
                  <div key={k} className="rr-turn">
                    <p>You: {l.text}</p>
                    {(l.ids.length > 0 || l.avoid.length > 0) && <p className="rr-heard">Heard as: {[...l.ids, ...l.avoid].map(label).join(" · ")}</p>}
                    <p className="rr-her">{rp.they}: {l.reply}</p>
                  </div>
                ))}
                <Anatomy r={r} edited={edits[r.id]} />
                {!state.rounds[i].won && state.rounds[i].turns > 0 && <button className="rr-btn small ghost" onClick={() => onRetry(i)}>Say it again</button>}
              </article>
            ))}
            <div className="rr-callout">
              <p className="rr-label">Remember</p>
              <p>{rp.remember}</p>
            </div>
            <button className="rr-btn" onClick={onAgain}>Do the role play again</button>
            <button className="rr-btn ghost" onClick={onHome}>Back to the dashboard</button>
          </div>
        </div>
        <p className="rr-foot">{pack.client.footer}</p>
      </div>
    </main>
  );
}
