import { useEffect, useRef, useState } from "react";
import { asset } from "../../content/text";

const mmss = (s: number) => (Number.isFinite(s) && s > 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

// A spoken case study: one recorded briefing with the words on screen. It tries to play on arrival; if the browser
// holds it back, the button is large and says what it does. A failure to play is silent and the text carries it.
export function Briefing({ label, text, src, hear, auto = false }: { label: string; text: string; src: string; hear: string; auto?: boolean }) {
  const el = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(0);
  const [len, setLen] = useState(0);
  const stop = () => { el.current?.pause(); setOn(false); };
  const play = () => { el.current?.play().then(() => setOn(true)).catch(() => setOn(false)); };
  useEffect(() => {
    // One audio element per briefing. It loads its length straight away so the player can show it.
    const a = new Audio(asset(src));
    a.preload = "metadata";
    a.onended = () => { setOn(false); setAt(0); };
    a.onerror = () => setOn(false);
    a.ontimeupdate = () => setAt(a.currentTime);
    a.onloadedmetadata = () => setLen(a.duration);
    el.current = a; setOn(false); setAt(0); setLen(0);
    if (auto) play();
    return () => { a.pause(); a.onended = a.onerror = a.ontimeupdate = a.onloadedmetadata = null; el.current = null; };
  }, [src]); // eslint-disable-line
  return (
    <div className={`rr-briefing ${on ? "playing" : ""}`}>
      <div className="rr-player">
        <button className="rr-playbtn" data-briefing onClick={() => (on ? stop() : play())} aria-label={on ? "Pause the briefing" : hear}>
          <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">{on ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor" /> : <path d="M8 5v14l11-7z" fill="currentColor" />}</svg>
        </button>
        <div className="rr-player-main">
          <p className="rr-label">{label}</p>
          <p className="rr-player-cta">
            <span className="rr-eq" aria-hidden="true"><i /><i /><i /><i /></span>
            {on ? "Playing" : at > 0 ? "Paused. Tap to carry on" : hear}
            <b>{mmss(at)} / {mmss(len)}</b>
          </p>
          <i className="rr-player-bar"><i style={{ width: `${len ? Math.min(100, (at / len) * 100) : 0}%` }} /></i>
        </div>
      </div>
      <p className="rr-brieftext">{text}</p>
    </div>
  );
}

const ICONS = [
  "M7 16a4 4 0 0 1 .6-7.96A5.5 5.5 0 0 1 18.2 9.2 3.5 3.5 0 0 1 17.5 16H7Zm2 2-1 3m5-3-1 3m5-3-1 3",
  "M3 20V11l5-4 5 4v9M13 20v-7l4-3 4 3v7M2 20h20M7 20v-4h2v4",
  "M12 21s-6-5.6-6-10.5A6 6 0 0 1 18 10.500C18 15.4 12 21 12 21Zm0-8a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z",
  "M4 5h16v11H9l-5 4V5Z",
];
/** Street intel: what the rep knows before they knock. Large, plain and scannable. */
export function Intel({ title, items, dark = false }: { title: string; items: { k: string; v: string }[]; dark?: boolean }) {
  return (
    <div className={`rr-intelc ${dark ? "dark" : ""}`}>
      <p className="rr-intelc-title">{title}</p>
      <div className={`n${items.length}`}>
        {items.map((it, i) => (
          <div key={it.k}>
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d={ICONS[i] ?? ICONS[3]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <p><b>{it.k}</b><span>{it.v}</span></p>
          </div>
        ))}
      </div>
    </div>
  );
}
