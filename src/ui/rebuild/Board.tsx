import { rebuild as pack } from "../../content/rebuildPack";

// What a rep has done in this session, worked out by the app from engine results. Nothing here is typed in.
export interface Progress { declared: boolean; drill: boolean; plays: { name: string; level: number }[]; prep: boolean; signed: number; firstTry: number; areas: number }

export function passItems(p: Progress) {
  const it = pack.board.pass.items;
  return [
    { text: it.declared, done: p.declared },
    { text: it.drill, done: p.drill },
    { text: it.plays, done: p.plays.length > 0 && p.plays.every((x) => x.level >= 3) },
    { text: it.prep, done: p.prep },
  ];
}
export function rankOf(p: Progress): string {
  const r = pack.board.ranks;
  if (passItems(p).every((x) => x.done)) return r.items[2].name;
  if (p.plays.length > 0 && p.plays.every((x) => x.level >= 2)) return r.items[1].name;
  if (p.plays.some((x) => x.level >= 1)) return r.items[0].name;
  return r.none;
}

/** The field pass: the gate before a rep's first day out. */
export function FieldPass({ p, compact = false }: { p: Progress; compact?: boolean }) {
  const b = pack.board.pass, items = passItems(p), n = items.filter((x) => x.done).length, clear = n === items.length;
  return (
    <div className={`rr-pass ${clear ? "clear" : ""}`} id="fieldpass">
      <div className="rr-pass-top">
        <div><p className="rr-label">{b.title}</p><p className="rr-pass-state">{clear ? b.cleared : b.not}</p></div>
        <b>{b.count.replace("{n}", String(n)).replace("{t}", String(items.length))}</b>
      </div>
      {!compact && <p className="rr-ev">{b.lead}</p>}
      <ul>{items.map((x) => <li key={x.text} className={x.done ? "done" : ""}><i aria-hidden="true">{x.done ? "✓" : ""}</i>{x.text}</li>)}</ul>
    </div>
  );
}

export function Board({ name, p }: { name: string; p: Progress }) {
  const b = pack.board, mine = rankOf(p);
  const rows = [...b.week.rows.map((r) => ({ ...r, me: false })), { rep: `${b.you} (${name})`, rank: mine, v: [p.signed, p.firstTry, p.areas, 1], me: true }]
    .sort((x, y) => y.v[0] - x.v[0] || y.v[1] - x.v[1]);
  const top = Math.max(1, ...rows.map((r) => r.v[0]));
  return (
    <>
      <section className="rr-band">
        <div className="rr-wrap">
          <p className="rr-kicker">{b.kicker}</p>
          <h1>{b.title}</h1>
          <p className="rr-lead">{b.lead}</p>
        </div>
      </section>
      <div className="rr-wrap rr-body" id="board">
        <p className="rr-sample">{b.sample}</p>
        <div className="rr-champion" id="champion">
          <div><p className="rr-label">{b.champion.label} · {b.champion.when}</p><b>{b.champion.rep}</b><p>{b.champion.line}</p></div>
          <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path d="M18 8h28v10a14 14 0 0 1-28 0V8Z" fill="currentColor" /><path d="M18 12H8v4a10 10 0 0 0 10 10M46 12h10v4a10 10 0 0 1-10 10" fill="none" stroke="currentColor" strokeWidth="4" /><path d="M28 32h8v10h-8zM20 42h24v6H20zM16 48h32v8H16z" fill="currentColor" /></svg>
        </div>
        <div className="rr-cols">
          <div className="rr-col">
            <div className="rr-h"><h2>{b.week.title}</h2><span>{b.week.note}</span></div>
            <table className="rr-board">
              <thead><tr><th scope="col">#</th><th scope="col">Rep</th>{b.week.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.rep} className={r.me ? "me" : ""}>
                    <td>{i + 1}</td>
                    <th scope="row">{r.rep}<span className="rr-rank">{r.rank}</span></th>
                    <td><span className="rr-lbar"><i style={{ width: `${(r.v[0] / top) * 100}%` }} /></span><b>{r.v[0]}</b></td>
                    {r.v.slice(1).map((v, j) => <td key={j}>{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="rr-h"><h2>{b.records.title}</h2><span>{b.records.note}</span></div>
            <div className="rr-champs" id="records">
              {b.records.items.map((c) => <div key={c.t}><p className="rr-label">{c.t}</p><b>{c.v}</b><span>{c.rep}</span></div>)}
            </div>
            <div className="rr-h"><h2>{b.champions.title}</h2></div>
            <div className="rr-champs">
              {b.champions.items.map((c) => <div key={c.t}><p className="rr-label">{c.t}</p><b>{c.rep}</b><span>{c.v}</span></div>)}
            </div>
          </div>
          <div className="rr-col">
            <div className="rr-best">
              <p className="rr-label">{b.best.title}</p>
              <b>{b.best.rep}</b>
              <span>{b.best.when}</span>
              <dl>{b.best.stats.map((s) => <div key={s.k}><dt>{s.k}</dt><dd>{s.v}</dd></div>)}</dl>
              <p>{b.best.line}</p>
            </div>
            <div className="rr-h"><h2>{b.ranks.title}</h2><span>{b.ranks.now}: {mine}</span></div>
            <ol className="rr-ranks">
              {b.ranks.items.map((r, i) => <li key={r.name} className={r.name === mine ? "on" : ""}><b>{i + 1}</b><div><h3>{r.name}</h3><p>{r.p}</p></div></li>)}
            </ol>
            <p className="rr-src">{b.ranks.src}</p>
            <FieldPass p={p} />
          </div>
        </div>
      </div>
    </>
  );
}
