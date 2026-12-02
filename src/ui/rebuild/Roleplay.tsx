import { usePhone } from "./usePhone";
import { useEffect, useMemo, useRef, useState } from "react";
import { rebuild as pack, type Scenario } from "../../content/rebuildPack";
import { asset, clean } from "../../content/text";
import { classify, coachNote, optionsFor, reduce, retry, signoff, skipRound, type Round, type RpState } from "../../engine/roleplay/engine";
import type { Reaction } from "../../engine/types";
import { Briefing, Intel } from "./Briefing";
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
        <button onClick={onBack} aria-label="Back to the dashboard">Back</button>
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

export function Brief({ rp, edits, level, setLevel, onBack, onGo, onOne }: { rp: Scenario; edits: Edits; level: Level; setLevel: (l: Level) => void; onBack: () => void; onGo: () => void; onOne: (round: number) => void }) {
  useEffect(() => { setVoiceDir(rp.voice); void warm(); }, [rp]);
  const phone = usePhone();
  const [more, setMore] = useState(false); // on a phone the reading sits behind one tap, so the door is one screen away
  return (
    <main className="rr rr-briefpage">
      <Top onBack={onBack} label={rp.group === "compliance" ? "Onboarding compliance" : `Day ${rp.day} · Module ${rp.module}`} />
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">Role play · {rp.who}</p>
          <h1>{rp.name}</h1>
          <p className="rr-lead">{rp.group === "compliance" ? rp.blurb : clean(rp.pull)}</p>
          {rp.intel?.brief && rp.intel.audio && <div className="rr-topbrief"><Briefing label={rp.leadupLabels.case} text={rp.intel.brief} src={rp.intel.audio} hear={rp.leadupLabels.hear} /></div>}
          <p className="rr-kicker" style={{ marginTop: 10 }}>{rp.levels.title}</p>
          <div className="rr-levels" role="radiogroup" aria-label={rp.levels.title}>
            {rp.levels.items.map((l) => (
              <button key={l.n} role="radio" aria-checked={level === l.n} className={level === l.n ? "on" : ""} onClick={() => setLevel(l.n as Level)}>
                <b>Level {l.n} · {l.name}</b><i>{l.who}</i><span>{l.p}</span>
              </button>
            ))}
          </div>
          <button className="rr-btn teal rr-go" onClick={() => { unlock(); onGo(); }}>Go to the door <span aria-hidden="true">→</span></button>
          {phone && <button className="rr-link rr-readfirst" aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Hide the reading" : "Read up first"}</button>}
        </div>
      </section>
      {(!phone || more) && <div className="rr-wrap rr-body">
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
                <div className="rr-h"><h2>{rp.kinds.title}</h2></div>
                <p className="rr-ev">{rp.kinds.lead}</p>
                <div className="rr-kinds">
                  {rp.kinds.items.map((k) => (
                    <div key={k.name}><h3>{k.name}</h3>{k.examples.map((e) => <p key={e}>{clean(e)}</p>)}</div>
                  ))}
                </div>
                <p className="rr-src">{pack.client.source}, {rp.kinds.src}</p>
                <div className="rr-h"><h2>{rp.kinds.list}</h2></div>
                <ul className="rr-ones">
                  {rp.rounds.map((r, i) => r.objection && (
                    <li key={r.id}><span><b>{r.kind}</b>{clean(r.objection)}</span><button className="rr-link" data-one={r.id} onClick={() => { unlock(); onOne(i); }}>{rp.kinds.one}</button></li>
                  ))}
                </ul>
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
              {rp.intel && <Intel title={rp.intel.title} items={rp.intel.items} />}
            </div>
            <button className="rr-btn teal rr-go wide" onClick={() => { unlock(); onGo(); }}>Go to the door <span aria-hidden="true">→</span></button>
            <p className="rr-foot">{pack.client.source}, module {rp.module}.</p>
            <div className="rr-stickygo"><button className="rr-btn teal" onClick={() => { unlock(); onGo(); }}>Go to the door <span aria-hidden="true">→</span></button></div>
          </div>
        </div>
      </div>}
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
  const [pause, setPause] = useState<number | null>(null); // the objection that just closed the door, until the rep chooses what next
  // The lead-up: the conversation so far, one beat at a time. -1 means it is over (or this is a retry).
  const [beat, setBeat] = useState(state.single || !rp.leadup.length ? -1 : 0);
  const raise = () => theySay([rp.rounds[first].objection || rp.rounds[Math.max(first - 1, 0)].win], "hesitate");
  // Each beat: a moment to take in the scene, the rep's line types out, a pause, then the homeowner answers.
  const [typed, setTyped] = useState(0);
  const [replied, setReplied] = useState(false);
  const timers = useRef<number[]>([]);
  const stopBeat = () => { timers.current.forEach((t) => { window.clearTimeout(t); window.clearInterval(t); }); timers.current = []; };
  // Most stages have more than one way to say them. The rep picks; either way the homeowner answers the same.
  type Way = { you: string; cite: string; fit?: boolean; whyNot?: string; whyNotSrc?: string };
  const waysOf = (b: number): Way[] => {
    const bt = rp.leadup[b] as { you: string; cite?: string; src: string; alt?: Way[] };
    const all: Way[] = [{ you: bt.you, cite: bt.cite || `Module ${bt.src}` }, ...(bt.alt ?? [])];
    // Turn the order by the beat so the line that does not fit is not always last.
    return all.map((_, i) => all[(i + b) % all.length]);
  };
  const [miss, setMiss] = useState<Way[]>([]); // lines the rep picked that do not fit this street
  const [briefed, setBriefed] = useState(!(beat >= 0 && rp.intel?.brief && rp.intel.audio)); // the case study is heard before the first knock
  const [way, setWay] = useState<number | null>(beat >= 0 && waysOf(beat).length > 1 ? null : 0);
  const [said, setSaid] = useState<string[]>([]); // what the rep chose at each beat, for the running conversation
  const ways = beat >= 0 ? waysOf(beat) : [];
  const youLine = beat >= 0 ? clean(ways[way ?? 0].you.replace("{name}", name)) : "";
  const goBeat = (b: number) => { setSaid((x) => { const y = [...x]; y[beat] = youLine; return y; }); hush(); setMiss([]); setWay(waysOf(b).length > 1 ? null : 0); setBeat(b); };
  const endLeadup = () => { stopBeat(); setBeat(-1); raise(); };
  const answer = (b: number) => {
    stopBeat();
    const bt = rp.leadup[b];
    setTyped(1e6); setReplied(true);
    if (bt.they) { setReaction(bt.pose as Reaction); void speak([bt.they]); }
    // The last line is the close. Nothing to wait for: the objection comes straight back.
    else if (b + 1 >= rp.leadup.length) timers.current.push(window.setTimeout(endLeadup, 900));
  };
  useEffect(() => {
    if (beat < 0 || way === null || !briefed) return;
    const b = beat; const len = youLine.length;
    setTyped(0); setReplied(false);
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    timers.current.push(window.setTimeout(() => {
      let n = 0;
      const iv = window.setInterval(() => {
        n = still ? len : n + 1; setTyped(n);
        if (n >= len) { window.clearInterval(iv); timers.current.push(window.setTimeout(() => answer(b), 800)); }
      }, 22);
      timers.current.push(iv);
    }, b === 0 ? 1400 : 500));
    return stopBeat;
  }, [beat, way, briefed]); // eslint-disable-line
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
    if (beat >= 0) setReaction("open"); else raise();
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
    // A lost objection closes the door. The next objection is a fresh start, never the same conversation carrying on.
    if (next.rounds[at].lost) { theySay(said.lines, said.reaction, () => setPause(at)); return; }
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
  const resume = (again: boolean) => {
    if (pause === null) return;
    unlock(); hush(); setMissed(0); setHelp(false); setCaption("");
    const to = again ? pause : state.round;
    if (again) setState(retry(state, pause, rp, false));
    setPause(null);
    theySay([rp.rounds[to].objection || rp.rounds[to].repeat], "hesitate");
  };
  const endHere = () => { hush(); const next = { ...state, over: true }; setState(next); onDone(next); };
  const typing = true; // every level can say it out loud or type; guided reps get the answers as well
  const choices = !busy && !state.over && ((level === 1 && !own) || missed >= 2) ? optionsFor(state, rp) : [];

  // After a miss: name the next step the rep has not used yet, with words the manual gives for it.
  const nudge = (() => {
    if (busy) return "";
    const labels = (lastSaid?.avoid ?? []).map((id) => rp.avoid.find((a) => a.id === id)?.label).filter(Boolean).join(", ");
    if (lastSaid?.slip && lastSaid.round === at) return rp.levels.slip.replace("{what}", labels).replace("{line}", `"${clean(edits[round.id] ?? round.manual)}"`);
    if (lastSaid && lastSaid.round === at && lastSaid.reply === rp.lines.same) return rp.levels.same.replace("{line}", `"${clean(rp.alts.groups.at(-1)?.lines[0] ?? round.manual)}"`);
    if (missed < 1) return "";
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
        <span>{beat >= 0 ? rp.name : state.single ? rp.levels.one : `${rp.group === "compliance" ? "Question" : "Objection"} ${(pause ?? at) + 1} of ${total}`} · {rp.rounds[pause ?? at].kind}</span>
      </div>
      <div className="rr-sheet">
        <ol className="rr-phases" aria-label="Where you are in the door">
          {rp.phases.items.map((ph) => <li key={ph} className={(beat >= 0 ? (rp.leadup[beat] as { phase?: string }).phase : rp.phases.items.at(-1)) === ph ? "on" : ""}><span>{ph}</span></li>)}
        </ol>
        <div className="rr-log" aria-hidden="true">
          {state.log.slice(-4).flatMap((l, i) => [<p key={`m${i}`} className="me">You: {l.text}</p>, <p key={`t${i}`}>{rp.they}: {l.reply}</p>])}
        </div>
        {beat >= 0 && !briefed && rp.intel?.brief && rp.intel.audio ? (
          <div className="rr-lead-up" id="arrive">
            <p className="rr-who">{rp.leadupLabels.arrive}</p>
            <Briefing label={rp.leadupLabels.case} text={rp.intel.brief} src={rp.intel.audio} hear={rp.leadupLabels.hear} auto />
            <Intel title={rp.intel.title} items={rp.intel.items} dark />
            <div className="rr-lead-foot">
              <button className="rr-btn teal" id="knock" onClick={() => { unlock(); setBriefed(true); }}>{rp.leadupLabels.knock} <span aria-hidden="true">→</span></button>
              <button className="rr-link" onClick={() => { unlock(); hush(); setBriefed(true); endLeadup(); }}>{rp.leadupLabels.skip}</button>
            </div>
          </div>
        ) : beat >= 0 ? (
          <div className="rr-lead-up">
            {beat > 0 && (
              <div className="rr-sofar" aria-label={rp.leadupLabels.sofar}>
                {rp.leadup.slice(Math.max(0, beat - 2), beat).flatMap((b, i) => [
                  <p key={`y${i}`} className="me">You: {said[Math.max(0, beat - 2) + i] ?? clean(b.you.replace("{name}", name))}</p>,
                  b.they ? <p key={`t${i}`}>{rp.they}: {b.they}</p> : null,
                ])}
              </div>
            )}
            <p className="rr-who">{rp.leadupLabels.title} · {beat + 1} of {rp.leadup.length} · {rp.leadup[beat].stage}</p>
            {way === null ? (
              <div className="rr-opts" id="ways" key={beat}>
                <p className="rr-label">{ways.some((v) => v.fit === false) ? rp.leadupLabels.fit : rp.leadupLabels.ways}</p>
                {ways.map((v, i) => <button key={v.you} disabled={miss.includes(v)} onClick={() => { unlock(); if (v.fit === false) setMiss([...miss, v]); else setWay(i); }}>{clean(v.you.replace("{name}", name))}<i>{v.cite}</i></button>)}
                {miss.map((v) => <p key={v.you} className="rr-nudge" id="misfit"><b>{rp.leadupLabels.misfit}</b> {clean(v.whyNot ?? "")} <i>{v.whyNotSrc}</i></p>)}
              </div>
            ) : (<>
            <p className="rr-yousaid"><b>You</b><span className="rr-type" aria-label={youLine}><span aria-hidden="true">{youLine.slice(0, typed)}</span>{typed < youLine.length && <em aria-hidden="true" />}<span className="rr-ghost" aria-hidden="true">{youLine.slice(typed)}</span></span><i>{ways[way ?? 0].cite}{ways.some((v) => v.fit === false) ? ` · ${rp.leadupLabels.fits}` : ""}</i></p>
            {rp.leadup[beat].why && typed >= youLine.length && <p className="rr-why"><b>{rp.leadupLabels.why}</b> {clean(rp.leadup[beat].why)} <i>{rp.leadup[beat].whySrc}</i></p>}
            <p className="rr-cap" aria-live="polite">{replied && rp.leadup[beat].they ? rp.leadup[beat].they : "\u00a0"}</p>
            </>)}
            <div className="rr-lead-foot">
              {way !== null && <button className="rr-btn teal" id="beat" onClick={() => {
                unlock();
                // A tap while the line is still typing finishes this beat. A tap after the answer moves on.
                if (way === null) setWay(ways.findIndex((v) => v.fit !== false));
                else if (!replied) answer(beat);
                else if (beat + 1 < rp.leadup.length) goBeat(beat + 1);
                else endLeadup();
              }}>{beat + 1 < rp.leadup.length ? rp.leadupLabels.next : rp.leadupLabels.last} <span aria-hidden="true">→</span></button>}
              <button className="rr-link" id="skip" onClick={() => { unlock(); hush(); endLeadup(); }}>{rp.leadupLabels.skip}</button>
            </div>
          </div>
        ) : pause !== null ? (
          <div className="rr-pause" id="pause">
            <p className="rr-who">{rp.levels.kind} · {rp.rounds[pause].kind}</p>
            <p className="rr-cap">{rp.pause.title}</p>
            <p className="rr-scene">{rp.pause.lead}</p>
            <div className="rr-help">
              <p className="rr-label">{rp.pause.what}</p>
              <p>{[...new Set(state.log.filter((l) => l.round === pause).flatMap((l) => l.avoid))].map((id) => rp.avoid.find((a) => a.id === id)?.label).filter(Boolean).join(". ") || rp.pause.timeout}</p>
              <p className="rr-label">{rp.pause.manual}, module {rp.rounds[pause].source}</p>
              <p>{clean(edits[rp.rounds[pause].id] ?? rp.rounds[pause].manual)}</p>
            </div>
            <div className="rr-lead-foot">
              <button className="rr-btn teal" id="again" onClick={() => resume(true)}>{rp.pause.again}</button>
              <button className="rr-link" id="nextobj" onClick={() => resume(false)}>{rp.pause.next}: {round.kind}</button>
              <button className="rr-link" onClick={endHere}>{rp.pause.end}</button>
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
        <p className="rr-who">{rp.who}{round.objection && <span className="rr-kind">{rp.group === "compliance" ? rp.levels.kindQ : rp.levels.kind} · {round.kind}</span>}</p>
        <p className="rr-cap" aria-live="polite">{caption || "…"}</p>
        {lastSaid && !busy && <p className="rr-you">You: {lastSaid.text}</p>}
        {lastSaid && !busy && lastSaid.round === at && lastSaid.ids.length > 0 && !lastSaid.avoid.length && (
          <p className="rr-frame"><b>{rp.levels.did}</b>{lastSaid.ids.map((id) => rp.actions.find((a) => a.id === id)?.label).filter(Boolean).map((l) => <span key={l}>{l}</span>)}</p>
        )}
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
          {level === 1 && <button className="rr-link" onClick={() => setOwn(!own)}>{own ? "Show me the answers" : "Hide the answers"}</button>}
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
      {r.more?.length ? (
        <div>
          <p className="rr-label">{pack.roleplay.alts.more}</p>
          <ul className="rr-more">{r.more.map((m) => <li key={m.text}><span>{clean(m.text)}</span><i>{m.src}</i></li>)}</ul>
        </div>
      ) : null}
      {r.why && (r.why.quote.startsWith("What to avoid: ")
        ? <div><p className="rr-label">What to avoid</p><p>{clean(r.why.quote.replace("What to avoid: ", ""))}</p><p className="rr-src">{r.why.src}</p></div>
        : <div><p className="rr-label">Why it works</p><p>{clean(r.why.quote)}</p><p className="rr-src">{r.why.src}</p></div>)}
    </div>
  );
}

const TAG = { shown: ["good", "Shown"], not_yet: ["miss", "Not yet"], not_tested: ["wait", "Not tested"] } as const;

export function SignOff({ rp, edits, state, onAgain, onRetry, onHome }: { rp: Scenario; edits: Edits; state: RpState; onAgain: () => void; onRetry: (round: number) => void; onHome: () => void }) {
  const s = useMemo(() => signoff(state, rp), [state, rp]);
  const coach = useMemo(() => coachNote(state, rp), [state, rp]);
  const label = (id: string) => rp.actions.find((a) => a.id === id)?.label ?? rp.avoid.find((a) => a.id === id)?.label ?? id;
  const phone = usePhone();
  // On a phone the full conversation sits behind one tap, unless there is a moment to say again.
  const [conv, setConv] = useState(() => state.rounds.some((r) => !r.won && r.turns > 0));
  return (
    <main className="rr rr-signpage">
      <Top onBack={onHome} label={rp.group === "compliance" ? "Onboarding compliance · Sign-off" : `Day ${rp.day} · Sign-off`} />
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">{rp.name} · {s.won} of {s.rounds} {rp.group === "compliance" ? "held" : "kept open"}</p>
          <h1>{s.signed ? <><em>Signed</em> off</> : <>Not <em>yet</em></>}</h1>
          <p className="rr-lead">{s.signed ? (s.all ? "You showed every item this role play tests." : "You kept every one open, with nothing the manual rules out.") : "You move on once you have shown your trainer every item."}</p>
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
            {phone && (
              <div className="rr-signacts">
                <button className="rr-btn" onClick={onAgain}>Do the role play again</button>
                <button className="rr-btn ghost" onClick={onHome}>Back to the dashboard</button>
              </div>
            )}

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
            {phone
              ? <button className={`rr-fold ${conv ? "on" : ""}`} aria-expanded={conv} onClick={() => setConv(!conv)}><b>{rp.rounds.length}</b><span>The conversation, line by line</span><i>{conv ? "Hide" : "Show"}</i></button>
              : <div className="rr-h"><h2>The conversation</h2></div>}
            {(!phone || conv) && rp.rounds.map((r, i) => (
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
