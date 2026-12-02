import { useEffect, useState } from "react";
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

const money = (n: number) => `$${n.toLocaleString("en-AU")}`;

/** A progress ring: one number against one target. The ring fills on arrival; the number is always written out. */
export function Ring({ value, of, size = 160, stroke = 14, tone = "teal", children }: { value: number; of: number; size?: number; stroke?: number; tone?: "teal" | "gold" | "white"; children: React.ReactNode }) {
  const [go, setGo] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => setGo(true), 120); return () => window.clearTimeout(t); }, []);
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, of ? value / of : 0));
  return (
    <div className={`rr-ring ${tone}`} style={{ width: size, height: size }} role="img" aria-label={`${value} of ${of}`}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="track" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" className="fill"
          strokeDasharray={c} strokeDashoffset={go ? c * (1 - f) : c} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="rr-ring-in">{children}</div>
    </div>
  );
}

export function Board({ name, p }: { name: string; p: Progress }) {
  const b = pack.board, L = b.labels, me = b.me, mine = rankOf(p), T = b.target.month;
  const rows = [...b.week.rows.map((r) => ({ ...r, me: false })), { rep: name, rank: mine, eng: me.eng, insp: me.insp, leads: me.leads, comm: me.comm, streak: me.streak, me: true }]
    .sort((x, y) => y.eng - x.eng || y.comm - x.comm);
  const at = rows.findIndex((r) => r.me), above = rows[at - 1], below = rows[at + 1];
  const chase = above ? L.behind.replace("{n}", String(above.eng - me.eng + 1)).replace("{rep}", above.rep) : L.lead.replace("{n}", String(me.eng - (below?.eng ?? 0)));
  const topComm = Math.max(...rows.map((r) => r.comm));
  const pass = passItems(p), passN = pass.filter((x) => x.done).length;
  const mineOf = (k: string) => (k === "eng" ? me.eng : k === "comm" ? me.comm : k === "streak" ? me.streak : 0);
  return (
    <div className="rr-lb" id="board">
      <section className="rr-lb-hero">
        <div className="rr-wrap">
          <p className="rr-sample">{b.sample}</p>
          <p className="rr-kicker">{b.kicker} · {b.month}</p>
          <div className="rr-lb-me">
            <Ring value={me.eng} of={T} size={230} stroke={20}>
              <b>{me.eng}</b><span>{L.of} {T}</span><i>{b.target.label}</i>
            </Ring>
            <div className="rr-lb-mine">
              <h1>{name}, you are <em>#{at + 1}</em></h1>
              <p className="rr-lb-chase" id="chase">{chase}</p>
              <dl>
                <div><dt>{L.commMonth}</dt><dd>{money(me.comm)}</dd></div>
                <div><dt>{L.pace}</dt><dd>{money(me.comm * 12)}<small>{L.year}</small></dd></div>
                <div><dt>{L.toTarget}</dt><dd>{T - me.eng}<small>to go</small></dd></div>
              </dl>
              <p className="rr-lb-clock">{L.left.replace("{n}", String(me.daysLeft))} · {me.streak} {L.streak}</p>
            </div>
            <div className="rr-lb-today">
              <p className="rr-label">{L.today}</p>
              <div>
                {me.today.map((t) => (
                  <Ring key={t.k} value={t.n} of={t.of} size={78} stroke={9} tone={t.n >= t.of ? "teal" : "white"}><b>{t.n >= t.of ? "✓" : `${t.n}/${t.of}`}</b><span>{t.k}</span></Ring>
                ))}
              </div>
              <p>{b.target.yearNote}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="rr-wrap rr-lb-body">

        <div className="rr-podium" id="podium">
          {[rows[1], rows[0], rows[2]].map((r, i) => {
            const place = i === 1 ? 1 : i === 0 ? 2 : 3;
            return (
              <div key={r.rep} className={`rr-pod p${place} ${r.me ? "me" : ""}`}>
                <span className="rr-place">{place}</span>
                <Ring value={r.eng} of={T} size={place === 1 ? 168 : 132} stroke={place === 1 ? 16 : 12} tone={place === 1 ? "gold" : "teal"}><b>{r.eng}</b><span>signed</span></Ring>
                <h3>{r.rep}{r.me ? " (you)" : ""}</h3>
                <p className="rr-pod-comm">{money(r.comm)}</p>
                <p className="rr-pod-sub">{L.commMonth}</p>
              </div>
            );
          })}
          <div className="rr-champion" id="champion">
            <p className="rr-label">{b.champion.label}</p>
            <b>{b.champion.rep}</b>
            <span>{b.champion.when}</span>
            <p>{b.champion.line}</p>
            <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true"><path d="M18 8h28v10a14 14 0 0 1-28 0V8Z" fill="currentColor" /><path d="M18 12H8v4a10 10 0 0 0 10 10M46 12h10v4a10 10 0 0 1-10 10" fill="none" stroke="currentColor" strokeWidth="4" /><path d="M28 32h8v10h-8zM20 42h24v6H20zM16 48h32v8H16z" fill="currentColor" /></svg>
          </div>
        </div>

        <div className="rr-h dark"><h2>{L.ladder}</h2><span>{L.ladderNote}</span></div>
        <ol className="rr-ladder" id="ladder">
          {rows.map((r, i) => (
            <li key={r.rep} className={r.me ? "me" : ""}>
              <b className="lb-n">{i + 1}</b>
              <div className="lb-who"><h3>{r.rep}{r.me ? " (you)" : ""}</h3>{r.rank !== b.ranks.none && <span className="rr-rank">{r.rank}</span>}</div>
              <div className="lb-eng"><b>{r.eng}</b><span>signed</span></div>
              <div className="lb-bar" title={`${money(r.comm)} ${L.commMonth.toLowerCase()}`}><i style={{ width: `${(r.comm / topComm) * 100}%` }} /><em>{money(r.comm)}</em></div>
              <div className="lb-sm"><b>{r.insp}</b><span>{L.insp}</span></div>
              <div className="lb-sm"><b>{r.leads}</b><span>{L.leads}</span></div>
            </li>
          ))}
        </ol>

        <div className="rr-h dark"><h2>{b.records.title}</h2><span>{b.records.note}</span></div>
        <div className="rr-records" id="records">
          {b.records.items.map((c) => {
            const gap = c.mine ? c.n - mineOf(c.mine) : 0;
            return (
              <div key={c.t}>
                <p className="rr-label">{c.t}</p>
                <b>{c.v}</b>
                <span>{c.rep}</span>
                {c.mine && <i>{gap > 0 ? L.away.replace("{n}", c.mine === "comm" ? money(gap) : String(gap)) : L.held}</i>}
              </div>
            );
          })}
        </div>

        <div className="rr-h dark"><h2>{L.training}</h2><span>{b.ranks.now}: {mine}</span></div>
        <div className="rr-lb-train">
          <div className="rr-lb-pass">
            <Ring value={passN} of={pass.length} size={120} stroke={12}><b>{passN}/{pass.length}</b><span>{b.pass.title}</span></Ring>
            <ol className="rr-ranks">
              {b.ranks.items.map((r, i) => <li key={r.name} className={r.name === mine ? "on" : ""}><b>{i + 1}</b><div><h3>{r.name}</h3><p>{r.p}</p></div></li>)}
            </ol>
          </div>
          <FieldPass p={p} />
        </div>
        <p className="rr-src">{b.ranks.src} {b.target.src}.</p>
      </div>
    </div>
  );
}
