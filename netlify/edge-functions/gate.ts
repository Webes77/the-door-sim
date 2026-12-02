// The password gate. It sits in front of the whole site, functions included.
// SITE_PASSWORD and GATE_SECRET live in Netlify's environment variables, never in the repo.
declare const Netlify: { env: { get(name: string): string | undefined } };

const enc = new TextEncoder();
async function sign(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// Compare two strings without stopping at the first difference.
function same(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
const page = (wrong: boolean) => `<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Sign in</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#2D3E50;font-family:Arial,sans-serif;color:#1E2833}form{background:#FAF9F6;padding:28px;width:min(360px,86vw);border-top:6px solid #2AACB8;display:flex;flex-direction:column;gap:12px}h1{margin:0;font-size:22px}input,button{font:inherit;font-size:16px;padding:12px;border:1px solid #AEB8C1}button{background:#2D3E50;color:#fff;border:0;font-weight:700;cursor:pointer}p{margin:0;font-size:14px;color:#55616E}</style></head>
<body><form method="post" action="/__gate"><h1>Private preview</h1><p>${wrong ? "That password is not right. Try again." : "Enter the password you were given."}</p><input type="password" name="password" autocomplete="current-password" aria-label="Password" autofocus required><button type="submit">Open</button></form></body></html>`;

export default async (req: Request, context: { next: () => Promise<Response> }): Promise<Response> => {
  const password = Netlify.env.get("SITE_PASSWORD"), secret = Netlify.env.get("GATE_SECRET");
  if (!password || !secret) return new Response("This site is not set up yet.", { status: 503, headers: { "content-type": "text/plain" } });

  // The pass changes whenever the password changes, so old cookies stop working.
  const pass = await sign(secret, `gate:${password}`);
  const cookie = (req.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith("gate="))?.slice(5) ?? "";
  if (same(cookie, pass)) return context.next();

  const url = new URL(req.url);
  if (req.method === "POST" && url.pathname === "/__gate") {
    const form = await req.formData().catch(() => null);
    if (form && same(String(form.get("password") ?? ""), password)) {
      return new Response(null, { status: 303, headers: { location: "/", "set-cookie": `gate=${pass}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=1209600` } });
    }
    return new Response(page(true), { status: 401, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  // A private link: the password rides in the address, so one tap opens the site with nothing to type.
  // The key is taken out of the address straight away and the visitor carries the same cookie as a typed sign-in.
  const key = url.searchParams.get("key");
  if (req.method === "GET" && key && same(key, password)) {
    url.searchParams.delete("key");
    return new Response(null, { status: 303, headers: { location: url.pathname + url.search, "cache-control": "no-store", "set-cookie": `gate=${pass}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=1209600` } });
  }
  if (url.pathname.startsWith("/api/")) return new Response(JSON.stringify({ error: "sign_in" }), { status: 401, headers: { "content-type": "application/json" } });
  return new Response(page(false), { status: 401, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
};

export const config = { path: "/*" };
