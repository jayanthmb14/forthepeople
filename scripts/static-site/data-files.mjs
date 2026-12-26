/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Which file answers which read-only API call on the static site.
 * Shared by the exporter (writes the files), the Worker (answers direct API
 * calls) and the small script in every page (goes straight to the file, so a
 * page view never uses up the Worker's free daily requests).
 *
 * dataFile(), answer() and pageFile() are copied into every page as text, so they may use
 * only their arguments and browser built-ins. Keep them small.
 */

/** "/api/data/news?district=x" → the file, plus what to do with its content. Null = no file for it. */
export function dataFile(pathname, search) {
  if (pathname.indexOf("/api/") !== 0) return null;
  const path = pathname.slice(5).replace(/\/+$/, "");
  if (!/^[a-z0-9/_-]+$/i.test(path) || /^(admin|cron|webhooks|payment\/(?!contributors$))/.test(path)) return null;
  const all = new URLSearchParams(search || "");
  const skip = {};
  // Lists are stored whole; filters, paging and sizes are applied by answer().
  if (/^data\/(contributors|update-log)$/.test(path)) skip.limit = skip.offset = skip.cursor = 1;
  if (path === "data/update-log") skip.filter = skip.module = 1;
  const isTenderList = /^tenders\/[a-z0-9-]+$/.test(path) && !/\/(live-districts|how-it-works)$/.test(path);
  const localized = /^data\/(news|insight|leader-news|responsibility-news|exam-news)$/.test(path);
  const parts = [];
  all.forEach((v, k) => {
    if (skip[k] || isTenderList || v === "" || (k === "locale" && (!localized || v === "en"))) return;
    parts.push(k + "-" + v.toLowerCase().replace(/[^a-z0-9-]/g, "_"));
  });
  parts.sort();
  const name = isTenderList ? path + "/list" : path + (parts.length ? "/" + parts.join("_") : "/index");
  return "/_data/" + name + ".json";
}

/** Applies the query's filters and paging to a stored list, the way the live route did. */
export function answer(pathname, search, body, now) {
  const q = new URLSearchParams(search || "");
  const limit = Math.max(1, Number(q.get("limit") || q.get("pageSize")) || 20);
  if (pathname === "/api/data/contributors") {
    if (!q.get("limit")) return body;
    const out = Object.assign({}, body);
    ["contributors", "subscribers", "oneTime"].forEach((k) => {
      if (Array.isArray(out[k])) out[k] = out[k].slice(Number(q.get("offset")) || 0, (Number(q.get("offset")) || 0) + limit);
    });
    return out;
  }
  if (pathname === "/api/data/update-log") {
    const by = { scrapers: ["scraper", "cron"], admin: ["admin_edit"], seeds: ["api"] }[q.get("filter")];
    let rows = body.data || [];
    if (by) rows = rows.filter((r) => by.indexOf(r.source) >= 0);
    if (q.get("module")) rows = rows.filter((r) => r.moduleName === q.get("module"));
    const from = q.get("cursor") ? rows.findIndex((r) => r.id === q.get("cursor")) + 1 : 0;
    const page = rows.slice(from, from + limit);
    const more = from + limit < rows.length;
    return Object.assign({}, body, { data: page, nextCursor: more ? page[page.length - 1].id : null });
  }
  if (Array.isArray(body.tenders) && /^\/api\/tenders\/[a-z0-9-]+\/?$/.test(pathname)) {
    const status = q.get("status") || "LIVE";
    const end = (t) => (t.bidSubmissionEnd ? Date.parse(t.bidSubmissionEnd) : NaN);
    const text = (q.get("search") || "").trim().toLowerCase();
    const min = Number(q.get("valueMin")) || 0;
    const max = Number(q.get("valueMax")) || 0;
    const rows = body.tenders.filter((t) => {
      if (status === "LIVE" && !(end(t) >= now)) return false;
      if (status === "CLOSING_SOON" && !(end(t) >= now && end(t) <= now + 48 * 3600e3)) return false;
      if (status === "ARCHIVE" && !(end(t) < now)) return false;
      if (["LIVE", "CLOSING_SOON", "ARCHIVE"].indexOf(status) < 0 && t.status !== status) return false;
      if ((min || max) && t.estimatedValueInr == null) return false;
      if (min && Number(t.estimatedValueInr) < min) return false;
      if (max && Number(t.estimatedValueInr) > max) return false;
      if (q.get("category") && !(t.category && t.category.slug === q.get("category"))) return false;
      if (q.get("mseReserved") === "true" && !t.mseReserved) return false;
      return !text || String(t.title).toLowerCase().indexOf(text) >= 0;
    });
    if (q.get("sortBy") === "published") rows.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    const page = Math.max(1, Number(q.get("page")) || 1);
    return Object.assign({}, body, { tenders: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, pageSize: limit });
  }
  return body;
}

/** The file with a page's content for in-place page changes; null = not a page of the site. */
export function pageFile(pathname) {
  const p = pathname.replace(/\/+$/, "");
  return /^\/(en|hi|kn)(\/[a-z0-9_-]+)*$/i.test(p) ? "/_rsc" + p + ".rsc" : null;
}

/** Calls whose stored content is a whole list that answer() has to cut down. */
export function needsAnswer(pathname) {
  return /^\/api\/(data\/(contributors|update-log)|tenders\/(?!live-districts|how-it-works)[a-z0-9-]+)\/?$/.test(pathname);
}

/**
 * True for an answer that says it failed. Some addresses answer 200 with an
 * empty list and an `error`, so that a page is never blank; saved as a file,
 * that would say "nothing here" until the next export.
 */
export function saysFailed(body) {
  return Boolean(body && (body.error || body.meta?.error));
}

/**
 * The script placed at the top of every exported page:
 *  - read-only API calls go straight to their file;
 *  - a tap on a link reads the new page's content file (/_rsc/…, saved beside
 *    the page) and changes the page in place. When that file is missing, or
 *    comes from a newer build, the link opens as a normal page load;
 *  - Next's own guesses at the next page are refused (one per visible link);
 *    instead the file is read as soon as a link is pointed at or touched.
 */
export function pageScript() {
  return (
    "(function(){var F=window.fetch,W={};" + dataFile + answer + needsAnswer + pageFile +
    `window.fetch=function(input,init){try{
var u=new URL(typeof input==="string"?input:input.url||String(input),location.href),m=((init&&init.method)||(input&&input.method)||"GET").toUpperCase();
if(u.origin===location.origin&&m==="GET"){
if(u.searchParams.has("_rsc")){var h=new Headers(init&&init.headers),p=pageFile(u.pathname);
if(!p||h.has("next-router-prefetch")||h.has("next-router-segment-prefetch"))return Promise.reject(new TypeError("static site: no guesses"));
return F.call(window,p,init&&init.signal?{signal:init.signal}:undefined).then(function(r){
if(r.ok&&(r.headers.get("content-type")||"").indexOf("text/x-component")===0)return r;
throw new TypeError("static site: full page load")})}
var f=dataFile(u.pathname,u.search);
if(f)return F.call(window,f,init&&init.signal?{signal:init.signal}:undefined).then(function(r){
if(!r.ok)return F.call(window,input,init);
if(!needsAnswer(u.pathname))return r;
return r.json().then(function(b){return new Response(JSON.stringify(answer(u.pathname,u.search,b,Date.now())),{status:200,headers:{"Content-Type":"application/json"}})})})
}}catch(e){}return F.apply(window,arguments)};
if(window.addEventListener)["pointerover","touchstart"].forEach(function(t){window.addEventListener(t,function(e){var a=e.target&&e.target.closest&&e.target.closest("a[href]");
if(!a||a.origin!==location.origin||a.pathname===location.pathname||a.target==="_blank")return;
var p=pageFile(a.pathname);if(!p||W[p]||(navigator.connection&&navigator.connection.saveData))return;W[p]=1;F.call(window,p,{priority:"low"}).catch(function(){})},{passive:true,capture:true})})})();`.replace(/\n/g, "")
  );
}
