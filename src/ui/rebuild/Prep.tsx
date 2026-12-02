import { useEffect, useState } from "react";
import { rebuild as pack } from "../../content/rebuildPack";
import { asset, clean } from "../../content/text";
import { Briefing, Intel } from "./Briefing";

// Area prep: read the street intel, then pick every opener that fits it. No scoring against the rep's record.
// The areas are made up. Every line and every reason is quoted from the pack.
export function Prep({ name, onDone }: { name: string; onDone: (right: number) => void }) {
  const a = pack.areas;
  const [at, setAt] = useState(0);
  const [, setMoved] = useState(false);
  const [picked, setPicked] = useState<Record<string, number[]>>({});
  const [first, setFirst] = useState<Record<string, boolean>>({}); // was the first pick in each area a fit
  const c = a.cases[at];
  const mine = picked[c.id] ?? [];
  const found = c.options.every((o, i) => !o.fit || mine.includes(i));
  const last = at === a.cases.length - 1;
  const pick = (i: number) => {
    if (mine.includes(i)) return;
    if (!mine.length) setFirst({ ...first, [c.id]: c.options[i].fit });
    setPicked({ ...picked, [c.id]: [...mine, i] });
  };
  const right = Object.values(first).filter(Boolean).length;
  const allFound = a.cases.every((k) => k.options.every((o, i) => !o.fit || (picked[k.id] ?? []).includes(i)));
  useEffect(() => { if (allFound) onDone(right); }, [allFound]); // eslint-disable-line
  const [calls, setCalls] = useState<Record<string, number[]>>({});
  return (
    <>
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">{a.kicker}</p>
          <h1>{a.title}</h1>
          <p className="rr-lead">{a.lead}</p>
        </div>
      </section>
      <div className="rr-wrap rr-body" id="prep">
        <div className="rr-how"><b>{a.stepsTitle}</b><ol className="rr-run dark">{a.steps.map((st, i) => <li key={st}><b>{i + 1}</b>{st}</li>)}</ol></div>
        <p className="rr-ev rr-choose">{a.choose}</p>
        <ol className="rr-areas">
          {a.cases.map((k, i) => (
            <li key={k.id}>
              <button className={i === at ? "on" : first[k.id] !== undefined ? "seen" : ""} onClick={() => { setMoved(true); setAt(i); }} aria-current={i === at}>
                <span className="rr-area-art"><img src={asset(k.art)} alt="" /><b>{i + 1}</b></span>
                <span className="rr-area-name">{k.name}</span>
                <span className="rr-area-place"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Zm12.5 3a3.500 3.500 0 0 0-2-3.150v6.300a3.500 3.500 0 0 0 2-3.150Z" fill="currentColor" /></svg>{k.place}</span>
              </button>
            </li>
          ))}
        </ol>

        <section className="rr-case" key={c.id}>
          <div className="rr-case-art"><img src={asset(c.art)} alt="" /><span>{at + 1} of {a.cases.length} · {c.place}</span></div>
          <div className="rr-case-brief">
            <h2>{c.name}</h2>
            <Briefing label={`${a.case} · ${a.listen}`} text={c.brief} src={c.audio} hear={a.hear} auto />
          </div>
        </section>
        <Intel title={a.intel} items={c.intel} />

        <div className="rr-h" style={{ marginTop: 30 }}><h2>{a.pick}</h2><span>{a.how}</span></div>
        <div className="rr-picks two">
          {c.options.map((o, i) => {
            const on = mine.includes(i);
            return (
              <div key={o.text} className={`rr-pick ${on ? (o.fit ? "fit" : "no") : ""}`}>
                <button onClick={() => pick(i)} aria-pressed={on}><em>{"ABCD"[i]}</em><span>{clean(o.text.replace("{name}", name))}<i>{o.cite}</i></span></button>
                {on && <p><span className={`rr-tag ${o.fit ? "good" : "miss"}`}>{o.fit ? a.fits : a.not}</span>{clean(o.why)} <i>{o.whySrc}</i></p>}
              </div>
            );
          })}
        </div>
        {found && (
          <div className="rr-callout" id="prepdone" style={{ marginTop: 16 }}>
            {last && <p className="rr-label">{a.done}</p>}
            {last && <p>{a.score.replace("{n}", String(right)).replace("{t}", String(a.cases.length))}</p>}
            <button className="rr-btn teal" id="nextarea" onClick={() => { if (last) { setPicked({}); setFirst({}); setAt(0); } else { setMoved(true); setAt(at + 1); } window.scrollTo(0, 0); }}>{last ? a.again : a.next} <span aria-hidden="true">→</span></button>
          </div>
        )}
        <p className="rr-src" style={{ marginTop: 14 }}>{a.note}</p>
        <div className="rr-h" style={{ marginTop: 36 }}><h2>{a.calls.title}</h2><span>{a.calls.lead}</span></div>
        <div className="rr-calls" id="calls">
          {a.calls.items.map((k) => (
            <div key={k.id} className="rr-call">
              <p className="rr-label">{k.name}</p>
              <p className="rr-callbrief">{k.brief}</p>
              <div className="rr-picks">
                {k.options.map((o, i) => {
                  const on = (calls[k.id] ?? []).includes(i);
                  return (
                    <div key={o.text} className={`rr-pick ${on ? (o.fit ? "fit" : "no") : ""}`}>
                      <button onClick={() => setCalls({ ...calls, [k.id]: [...(calls[k.id] ?? []), i] })} aria-pressed={on}>{o.text}</button>
                      {on && <p><span className={`rr-tag ${o.fit ? "good" : "miss"}`}>{o.fit ? "Yes" : "No"}</span>{clean(o.why)} <i>{o.whySrc}</i></p>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
