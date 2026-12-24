// Free Cloudflare Worker, placed in Mumbai (see wrangler.jsonc "placement").
// Some government sites do not answer servers outside India (first Render in
// Singapore, then the GitHub Actions runners). This passes those requests on.
// Not an open proxy: it needs the bearer token and only reaches TARGETS, each
// an exact method + host + path. tests/india-relay.test.ts checks that every
// address the collectors ask for is here.
// upsc.gov.in is deliberately absent: it refuses automated readers, and we do
// not work around that.
const exact = (...paths) => new RegExp(`^(?:${paths.join("|")})$`);
const ROBOTS = "/robots\\.txt";
const NREGA = "/netnrega/nrega_ataglance/";
const UDISE = "/open-services/v1\\.1/";

const TARGETS = [
  { method: "GET", host: "api.data.gov.in", path: /^\/resource\/[0-9a-f-]{36}$/ },
  { method: "POST", host: "water.karnataka.gov.in", path: /^\/CommonXyZABC\.aspx\/GetReservoirLocs$/ },
  // MGNREGA: the figures page alone takes 20 s or more, so it waits longer.
  { method: "GET", host: "mnregaweb4.dord.gov.in", path: exact(`${NREGA}At_a_glance\\.aspx`, `${NREGA}all_lvl_details_new\\.aspx`), timeoutMs: 59_000 },
  { method: "POST", host: "mnregaweb4.dord.gov.in", path: exact(`${NREGA}At_a_glance\\.aspx`), timeoutMs: 59_000 },
  // UDISE+ school figures.
  { method: "GET", host: "api.udiseplus.gov.in", path: exact(`${UDISE}acad-year-master/public`, `${UDISE}states/\\d+`, `${UDISE}districts/\\d+/\\d+`) },
  { method: "POST", host: "api.udiseplus.gov.in", path: exact(`${UDISE}kpi/edu-highlights`) },
  // Exam bodies.
  { method: "GET", host: "ssc.gov.in", path: exact(ROBOTS, "/api/admin/5\\.1/liveExams") },
  { method: "GET", host: "tnpsc.gov.in", path: exact(ROBOTS, "/", "/home\\.aspx") },
  { method: "GET", host: "tnpsc.gov.in", path: exact("/document/(?:english|tamil)/[\\w.%()-]+\\.pdf"), timeoutMs: 28_000 },
  { method: "GET", host: "kpsc.karnataka.gov.in", path: exact(ROBOTS, "/en") },
  { method: "GET", host: "cetonline.karnataka.gov.in", path: exact(ROBOTS, "/kea/[a-z0-9]+\\.aspx") },
];
const DEFAULT_TIMEOUT_MS = 19_000;
// Cookie: MGNREGA's ASP.NET form lives in a session. Accept-Language: some
// portals answer 500 without one.
const PASS_HEADERS = ["content-type", "referer", "user-agent", "accept", "accept-language", "cookie"];

/** The rule that allows this request, or null. */
export function findTarget(method, target) {
  let u;
  try { u = new URL(target); } catch { return null; }
  if (u.protocol !== "https:" || u.port || u.username || u.password) return null;
  // An encoded slash could be read as a different path by the far server.
  if (/%2f|%5c/i.test(u.pathname)) return null;
  return TARGETS.find((t) => t.method === method && t.host === u.hostname && t.path.test(u.pathname)) ?? null;
}

export function isAllowed(method, target) {
  return findTarget(method, target) !== null;
}

/** A refusal by the relay itself, marked so it is not read as the publisher's answer. */
function refuse(message, status) {
  return new Response(message, { status, headers: { "x-relay-refused": message } });
}

async function sameSecret(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest("SHA-256", enc.encode(s))));
  return crypto.subtle.timingSafeEqual(x, y);
}

const worker = {
  async fetch(req, env) {
    const auth = req.headers.get("authorization") ?? "";
    const secret = env.INDIA_FETCH_SECRET || env.CRON_SECRET;
    if (!secret || !(await sameSecret(auth, `Bearer ${secret}`))) {
      return refuse("unauthorized", 401);
    }
    const target = req.headers.get("x-target-url") ?? "";
    const rule = findTarget(req.method, target);
    if (!rule) return refuse("target not allowed", 403);

    const headers = new Headers();
    for (const h of PASS_HEADERS) {
      const v = req.headers.get(h);
      if (v) headers.set(h, v);
    }
    const body = req.method === "POST" ? await req.text() : undefined;
    try {
      // "manual": a redirect must not lead outside the allowlist.
      const res = await fetch(target, { method: req.method, headers, body, redirect: "manual", signal: AbortSignal.timeout(rule.timeoutMs ?? DEFAULT_TIMEOUT_MS) });
      const out = new Headers({ "content-type": res.headers.get("content-type") ?? "application/octet-stream", "cache-control": "no-store" });
      // One header per cookie: joined with commas they cannot be told apart.
      for (const c of res.headers.getSetCookie()) out.append("set-cookie", c);
      return new Response(res.body, { status: res.status, headers: out });
    } catch (e) {
      console.log("upstream failed", new URL(target).hostname, e?.name);
      return new Response("upstream did not answer", { status: 504 });
    }
  },
};
export default worker;
