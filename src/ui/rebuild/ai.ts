// Ask the server to label what the rep said. Any failure returns null and the scripted matcher takes over.
// A technical failure is never scored against the rep.
export interface Heard { ids: string[]; avoid: string[] }

const TIMEOUT_MS = 7000;
let off = false; // no AI on this site (the private preview, or no key): stop asking after the first miss
export let aiOn = false; // true once a call has worked in this visit

export async function classifyAI(scenario: string, round: number, text: string): Promise<Heard | null> {
  if (off) return null;
  const ctl = new AbortController();
  const timer = window.setTimeout(() => ctl.abort(), TIMEOUT_MS);
  const started = performance.now();
  try {
    const res = await fetch("/api/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario, round, text }), signal: ctl.signal });
    if (res.status === 404 || res.status === 405 || res.status === 503) { off = true; return null; }
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("json")) return null;
    const data = await res.json();
    if (!Array.isArray(data.ids) || !Array.isArray(data.avoid)) return null;
    aiOn = true;
    console.info("classify", { ms: Math.round(performance.now() - started), server_ms: data.ms });
    return { ids: data.ids, avoid: data.avoid };
  } catch {
    return null; // timed out or offline
  } finally {
    window.clearTimeout(timer);
  }
}
