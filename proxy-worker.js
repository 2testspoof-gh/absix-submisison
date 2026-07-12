/**
 * XARF Relay — CORS proxy (Cloudflare Worker) for Abusix Global Reporting
 * -------------------------------------------------------------
 * Needed if the portal shows a "could not reach Abusix directly (CORS)"
 * error. Browsers block cross-origin requests from your GitHub Pages origin
 * to datachannels.abusix.com. This Worker relays them server-to-server.
 *
 * This is a SEPARATE worker from the Spamhaus and AbuseIPDB ones — Abusix
 * authenticates with an `x-api-key` header. Deploy it as its own worker.
 *
 * Your API key is NOT stored here — it is forwarded straight through in the
 * `x-api-key` header the browser sends.
 *
 * DEPLOY (free tier is plenty):
 *   1. dash.cloudflare.com → Workers & Pages → Create application
 *      → Workers → Hello World → Deploy
 *   2. Edit code → delete default → paste this file → Deploy
 *   3. Copy the Worker URL, e.g. https://xarf-relay.<you>.workers.dev
 *   4. In the portal: Advanced → API endpoint override →
 *        https://xarf-relay.<you>.workers.dev   (base only, no path)
 *
 * SECURITY: lock ALLOW_ORIGIN to your Pages URL so only your portal can use it.
 */

const UPSTREAM = "https://datachannels.abusix.com";
const ALLOW_ORIGIN = "*"; // e.g. "https://<user>.github.io"

export default {
  async fetch(request) {
    const origin = ALLOW_ORIGIN;

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors(origin) });
    }

    const url = new URL(request.url);
    const target = UPSTREAM + url.pathname + url.search;

    const headers = new Headers();
    const key = request.headers.get("x-api-key");
    if (key) headers.set("x-api-key", key);
    const ct = request.headers.get("Content-Type");
    if (ct) headers.set("Content-Type", ct);
    headers.set("Accept", request.headers.get("Accept") || "application/json");

    const init = { method: request.method, headers };
    if (!["GET", "HEAD"].includes(request.method)) {
      init.body = await request.text();
    }

    let upstream;
    try {
      upstream = await fetch(target, init);
    } catch (e) {
      return json({ state: "error", error: "proxy upstream error" }, 502, origin);
    }

    const body = await upstream.text();
    const out = new Headers(cors(origin));
    out.set("Content-Type", upstream.headers.get("Content-Type") || "application/json");
    return new Response(body, { status: upstream.status, headers: out });
  },
};

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "x-api-key,Content-Type,Accept",
    "Access-Control-Max-Age": "86400",
  };
}
function json(obj, status, origin) {
  const h = new Headers(cors(origin));
  h.set("Content-Type", "application/json");
  return new Response(JSON.stringify(obj), { status, headers: h });
}
