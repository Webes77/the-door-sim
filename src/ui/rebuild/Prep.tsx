import { useEffect, useState } from "react";
import { rebuild as pack } from "../../content/rebuildPack";
import { clean } from "../../content/text";
import { Briefing } from "./Briefing";

// Area prep: read the street intel, then pick every opener that fits it. No scoring against the rep's record.
// The areas are made up. Every line and every reason is quoted from the pack.
export function Prep({ name, onDone }: { name: string; onDone: (right: number) => void }) {
  const a = pack.areas;
  const [at, setAt] = useState(0);
  const [moved, setMoved] = useState(false); // read the next briefing out once the rep has started moving through them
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
        <ol className="rr-areas">
          {a.cases.map((k, i) => (
            <li key={k.id}><button className={i === at ? "on" : first[k.id] !== undefined ? "seen" : ""} onClick={() => { setMoved(true); setAt(i); }}><b>{i + 1}</b>{k.name}</button></li>
          ))}
        </ol>
        <div className="rr-cols">
          <div className="rr-col">
            <div className="rr-h"><h2>{c.name}</h2><span>{at + 1} of {a.cases.length}</span></div>
            <Briefing label={`${a.case} · ${c.place}`} text={c.brief} src={c.audio} hear={a.hear} auto={moved} />
            <dl className="rr-intel light wide"><dt>{a.intel}</dt>{c.intel.map((it) => <dd key={it.k}><b>{it.k}</b>{it.v}</dd>)}</dl>
            <p className="rr-ev">{a.how}</p>
            <p className="rr-src">{a.note}</p>
          </div>
          <div className="rr-col">
            <div className="rr-h"><h2>{a.pick}</h2></div>
            <div className="rr-picks">
              {c.options.map((o, i) => {
                const on = mine.includes(i);
                return (
                  <div key={o.text} className={`rr-pick ${on ? (o.fit ? "fit" : "no") : ""}`}>
                    <button onClick={() => pick(i)} aria-pressed={on}>{clean(o.text.replace("{name}", name))}<i>{o.cite}</i></button>
                    {on && <p><span className={`rr-tag ${o.fit ? "good" : "miss"}`}>{o.fit ? a.fits : a.not}</span>{clean(o.why)} <i>{o.whySrc}</i></p>}
                  </div>
                );
              })}
            </div>
            {found && (
              <div className="rr-callout" id="prepdone">
                {last && <p className="rr-label">{a.done}</p>}
                {last && <p>{a.score.replace("{n}", String(right)).replace("{t}", String(a.cases.length))}</p>}
                <button className="rr-btn teal" id="nextarea" onClick={() => { if (last) { setPicked({}); setFirst({}); setAt(0); } else { setMoved(true); setAt(at + 1); } window.scrollTo(0, 0); }}>{last ? a.again : a.next} <span aria-hidden="true">→</span></button>
              </div>
            )}
          </div>
        </div>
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
