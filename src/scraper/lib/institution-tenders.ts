/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Institution notice pages (pure parsers; no network, no DB).
//
// Some bodies publish tenders on their own page, often ones that are not on
// a GePNIC portal (GeM bids, MSTC e-tenders). Each adapter reads one public
// page that needs no login and no captcha and whose robots.txt allows it
// (checked 24 Oct 2026):
//
//   CFTRI    https://www.cftri.res.in/tenders   (CSIR-CFTRI, Mysuru)
//            One table: reference no + title, posted on, bid start /
//            last date / opening (superseded dates are struck through),
//            notice PDF and the portal the bids go to. Rows whose bids go
//            to etenders.gov.in or eprocure.gov.in are skipped here: the
//            GePNIC collector reads those from the portal itself, with
//            value and fees, and a second copy would list them twice.
//   BRBNMPL  https://www.brbnmpl.co.in/tender/  (Bharatiya Reserve Bank Note
//            Mudran, presses at Mysuru and Salboni, West Bengal)
//            One table: tender no, open date, title, closing date. Dates
//            carry no time: the closing date is kept as the end of that day.
//            A row is kept only when its title or number says Mysuru; a
//            Salboni-only row, or one that names no press, is skipped.
//
// Money is not on these pages, so estimatedValueInr is stored as null (not
// published), never 0.
// ═══════════════════════════════════════════════════════════
import * as cheerio from "cheerio";

export interface InstitutionTender {
  /** The body's own reference / tender number (unique within the page). */
  sourceTenderId: string;
  title: string;
  refNo: string | null;
  publishedAt: Date | null;
  bidStartAt: Date | null;
  bidEndAt: Date | null;
  openingAt: Date | null;
  preBidAt: Date | null;
  /** Absolute URL of the notice (PDF or page). */
  noticeUrl: string | null;
  /** Host of the portal the bids go to ("gem.gov.in", "mstcecommerce.com"), when the page says. */
  bidPortalHost: string | null;
  /** Free-text mention the district rule uses (BRBNMPL: which press). */
  place: string | null;
}

/** Portals the GePNIC collector already reads: an institution row that sends bids there is a duplicate. */
export const COVERED_PORTAL_HOSTS = ["etenders.gov.in", "eprocure.gov.in", "defproc.gov.in", "eprocurebel.co.in"];

const MONTHS: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

/** IST wall-clock time → Date (IST = UTC+5:30); null for a roll-over such as 31 Feb. */
function ist(y: number, mon: number, d: number, h = 0, min = 0): Date | null {
  if (h > 23 || min > 59) return null;
  const date = new Date(Date.UTC(y, mon, d, h, min) - 330 * 60_000);
  const back = new Date(date.getTime() + 330 * 60_000);
  return back.getUTCDate() === d && back.getUTCMonth() === mon ? date : null;
}

/**
 * The first date in a line, with its time when there is one, as Indian time:
 * "25.09.2026 at 1830 Hrs", "17-11-2026 1500 Hrs", "24.10.2026 till 05:00 PM",
 * "25.09.2026" (midnight). A line with no date → null ("-").
 */
export function parseDotDate(s: string | null | undefined): Date | null {
  const m = /(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:\D{0,12}?(?:(\d{2})(\d{2})\s*Hrs|(\d{1,2}):(\d{2})\s*(AM|PM)))?/i.exec(s ?? "");
  if (!m) return null;
  let h = 0;
  let min = 0;
  if (m[4]) {
    h = Number(m[4]);
    min = Number(m[5]);
  } else if (m[6]) {
    const h12 = Number(m[6]);
    if (h12 < 1 || h12 > 12) return null;
    h = (h12 % 12) + (m[8].toUpperCase() === "PM" ? 12 : 0);
    min = Number(m[7]);
  }
  return ist(Number(m[3]), Number(m[2]) - 1, Number(m[1]), h, min);
}

/** "07 Oct 2026" → midnight IST; null when malformed. `endOfDay` gives 23:59 IST instead. */
export function parseDayMonthYear(s: string | null | undefined, endOfDay = false): Date | null {
  const m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})$/.exec((s ?? "").replace(/\s+/g, " ").trim());
  if (!m) return null;
  const mon = MONTHS[m[2].toLowerCase()];
  if (mon === undefined) return null;
  return ist(Number(m[3]), mon, Number(m[1]), endOfDay ? 23 : 0, endOfDay ? 59 : 0);
}

const clean = (s: string) => s.replace(/ /g, " ").replace(/\s+/g, " ").trim();
const hostOf = (href: string | undefined): string | null => {
  try {
    return href ? new URL(href).host.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
};
const absolute = (href: string | undefined, base: string): string | null => {
  try {
    return href ? new URL(href, base).toString() : null;
  } catch {
    return null;
  }
};

// ── CFTRI ────────────────────────────────────────────────────

/**
 * The dates cell. Superseded (struck-through) values are dropped. Two layouts:
 *   "25.09.2026 at 1830 Hrs / 12.10.2026 till 1500 Hrs / Technical bid opening / 13.10.2026 at 1500 Hrs"
 *   "Last Date & Time of Submission of e-Bid: 17-11-2026 1500 Hrs / Bid opening online on 18-11-2026 1530 Hrs"
 * and the older "13.10.2026 from 03:00 PM / 24.10.2026 till 05:00 PM / Technical Bid opening date / 26.10.2026 at 03:00 PM".
 */
export function parseCftriDates(cellHtml: string): { start: Date | null; end: Date | null; opening: Date | null } {
  const live = cellHtml.replace(/<s>[\s\S]*?<\/s>/gi, "");
  const lines = live
    .split(/<br\s*\/?>/i)
    .map((l) => clean(cheerio.load(`<p>${l}</p>`)("p").text()))
    .filter(Boolean);
  let start: Date | null = null;
  let end: Date | null = null;
  let opening: Date | null = null;
  let afterOpeningLabel = false;
  for (const l of lines) {
    const date = parseDotDate(l);
    if (/bid opening|opening date/i.test(l) && !date) {
      afterOpeningLabel = true; // a label; its date is on the next line
    } else if (/bid opening|opening online/i.test(l)) {
      opening = date;
    } else if (/\btill\b|last date|submission of e-?bid/i.test(l)) {
      if (!end) end = date;
    } else if (date) {
      if (afterOpeningLabel) opening = date;
      else if (!start && !end) start = date;
    }
  }
  return { start, end, opening };
}

/**
 * CFTRI's site since November 2026 (Drupal): one card per tender,
 *   li.cftri-tcard > .cftri-tcard__tag ("GeM" / "CPP Portal" / kind),
 *   .cftri-tcard__title a, .cftri-tcard__ref (the tender number),
 *   dl.cftri-tcard__dates ("Posted 30 Oct 2026", "Last date 19 Nov 2026"),
 *   ul.cftri-tcard__docs a (the notice PDF).
 * "CPP Portal" cards send bids to eprocure.gov.in, which the GePNIC collector
 * already reads, so bidPortalHost marks them as covered (dropped downstream).
 */
export function parseCftriCards(html: string, pageUrl: string): InstitutionTender[] {
  const $ = cheerio.load(html);
  const out: InstitutionTender[] = [];
  const seen = new Set<string>();
  $("li.cftri-tcard").each((_, li) => {
    const card = $(li);
    const title = clean(card.find(".cftri-tcard__title").first().text());
    const refText = clean(card.find(".cftri-tcard__ref").first().text()).replace(/^Tender number:\s*/i, "");
    const ref = /^(\S+)/.exec(refText)?.[1] ?? "";
    if (!title || !ref || seen.has(ref)) return;
    seen.add(ref);
    const dates = clean(card.find(".cftri-tcard__dates").first().text());
    const posted = /Posted\s*(\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/i.exec(dates)?.[1];
    const last = /Last date\s*(\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/i.exec(dates)?.[1];
    const tags = card.find(".cftri-tcard__tag").map((_i, t) => clean($(t).text())).get();
    const portal = tags.some((t) => /^GeM$/i.test(t)) || /GEM\//i.test(refText)
      ? "gem.gov.in"
      : tags.some((t) => /CPP Portal/i.test(t))
        ? "eprocure.gov.in"
        : null;
    const notice = card.find(".cftri-tcard__docs a").first().attr("href") ?? card.find(".cftri-tcard__title a").first().attr("href");
    out.push({
      sourceTenderId: ref.slice(0, 120),
      title: title.slice(0, 500),
      refNo: refText.slice(0, 200),
      publishedAt: parseDayMonthYear(posted),
      bidStartAt: null,
      bidEndAt: parseDayMonthYear(last, true),
      openingAt: null,
      preBidAt: null,
      noticeUrl: absolute(notice, pageUrl),
      bidPortalHost: portal,
      place: null,
    });
  });
  return out;
}

export function parseCftriTenders(html: string, pageUrl: string): InstitutionTender[] {
  // The card layout (Nov 2026 onwards) first; the old table layout below stays for older copies.
  const cards = parseCftriCards(html, pageUrl);
  if (cards.length) return cards;
  const $ = cheerio.load(html);
  const out: InstitutionTender[] = [];
  const seen = new Set<string>();
  $("table tr").each((_, tr) => {
    const tds = $(tr).children("td");
    if (tds.length !== 4) return;
    const first = $(tds[0]);
    const text = clean(first.text());
    const ref = /(?:Tender\s+(?:Reference|Enquiry)\s*(?:No\.?|Number)?\s*:?)\s*(.+?)\s+Dated\s+\d/i.exec(text)?.[1]?.trim();
    const title = clean(first.find("font").first().text());
    if (!ref || !title || seen.has(ref)) return;
    const dates = parseCftriDates($(tds[2]).html() ?? "");
    const links = $(tds[3]).find("a");
    const notice = links.first().attr("href");
    const portalLink = links.filter((_i, a) => /^https?:/i.test($(a).attr("href") ?? "")).last().attr("href");
    const preBid = /Pre-?Bid Meeting Date:?\s*(\d{1,2}[-.]\d{1,2}[-.]\d{4}\s*at\s*\d{4}\s*Hrs)/i.exec(text)?.[1];
    seen.add(ref);
    out.push({
      sourceTenderId: ref.slice(0, 120),
      title: title.slice(0, 500),
      refNo: ref.slice(0, 200),
      publishedAt: parseDotDate($(tds[1]).text()),
      bidStartAt: dates.start,
      bidEndAt: dates.end,
      openingAt: dates.opening,
      preBidAt: preBid ? parseDotDate(preBid) : null,
      noticeUrl: absolute(notice, pageUrl),
      bidPortalHost: hostOf(portalLink),
      place: null,
    });
  });
  return out;
}

// ── BRBNMPL ──────────────────────────────────────────────────

/** Which press does a BRBNMPL row concern? Mysuru wins when both are named; unknown = null. */
export function brbnmplPress(title: string, tenderNo: string): "mysuru" | "salboni" | null {
  const t = `${title} ${tenderNo}`;
  if (/\bmysuru\b|\bmysore\b|\/MYS\//i.test(t)) return "mysuru";
  if (/\bsalboni\b|\/SAL\//i.test(t)) return "salboni";
  return null;
}

export function parseBrbnmplTenders(html: string, pageUrl: string): InstitutionTender[] {
  const $ = cheerio.load(html);
  const out: InstitutionTender[] = [];
  const seen = new Set<string>();
  $("tr").each((_, tr) => {
    const tds = $(tr).children("td");
    if (tds.length !== 8 || !/^\d+$/.test(clean($(tds[0]).text()))) return;
    const no = clean($(tds[1]).text());
    const titleCell = $(tds[3]);
    // The title is the first link; corrigenda are appended as "02. Corrigendum-1 uploaded as File-02."
    const rawTitle = clean(titleCell.find("a").first().text()).replace(/\s+0\d\.\s*Corrigend.*$/i, "").trim();
    const published = parseDayMonthYear($(tds[2]).text());
    const closing = parseDayMonthYear($(tds[4]).text(), true);
    if (!no || !rawTitle || !published || !closing || seen.has(no)) return;
    seen.add(no);
    const tags = Array.from(rawTitle.matchAll(/\[([^\]]+)\]/g), (m) => m[1].toLowerCase());
    const title = rawTitle.replace(/\[[^\]]+\]\s*/g, "").trim();
    const links = $(tr).find("a");
    // The title's own page first, else the first document.
    const notice = absolute(links.first().attr("href")?.replace(/[?&]back=\d+$/, ""), pageUrl);
    const press = brbnmplPress(rawTitle, no);
    out.push({
      sourceTenderId: no.slice(0, 120),
      title: title.slice(0, 500),
      refNo: no.slice(0, 200),
      publishedAt: published,
      bidStartAt: published,
      bidEndAt: closing,
      openingAt: null,
      preBidAt: null,
      noticeUrl: notice,
      bidPortalHost: tags.includes("mstc") ? "mstcecommerce.com" : tags.includes("gem") || /^GEM\//i.test(no) ? "gem.gov.in" : null,
      place: press,
    });
  });
  return out;
}
