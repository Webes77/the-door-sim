import { useEffect, useRef, useState } from "react";
import { asset } from "../../content/text";

// A spoken case study: one recorded briefing with the words on screen. A failure to play is silent; the text carries it.
export function Briefing({ label, text, src, hear, auto = false }: { label: string; text: string; src: string; hear: string; auto?: boolean }) {
  const el = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(false);
  const stop = () => { el.current?.pause(); el.current = null; setOn(false); };
  const play = () => {
    stop();
    const a = new Audio(asset(src));
    el.current = a; a.onended = () => setOn(false); a.onerror = () => setOn(false);
    a.play().then(() => setOn(true)).catch(() => setOn(false));
  };
  useEffect(() => { if (auto) play(); return stop; }, [src]); // eslint-disable-line
  return (
    <div className="rr-briefing">
      <p className="rr-label">{label}</p>
      <p className="rr-brieftext">{text}</p>
      <button className={`rr-btn small ${on ? "ghost" : "teal"}`} data-briefing onClick={() => (on ? stop() : play())}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">{on ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor" /> : <path d="M7 4v16l13-8z" fill="currentColor" />}</svg>
        {on ? "Stop" : hear}
      </button>
    </div>
  );
}
