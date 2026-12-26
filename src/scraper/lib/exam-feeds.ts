/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Per-source parsers for the commissions' own pages (pure, no DB/network)
// Oct 2026. UPSC and SSC live in exam-sources.ts; these are the rest.
//
//  TNPSC   tnpsc.gov.in/home.aspx           "Announcements": press releases
//          naming "Notification No. 07/2026, dated 11.08.2026 … scheduled to
//          be held on 01.11.2026 … hall ticket".
//          tnpsc.gov.in/ (root)             the newest notification and its
//          English PDF; the PDF's "Important Dates" lines give the application
//          window and exam date.
//  NTA     nta.ac.in                        "Latest @ NTA" public notices; a
//          notice that invites applications carries the schedule table
//          (application window, exam dates).
//  DSSSB   dsssb.delhi.gov.in               vacancy notices / advertisement
//          numbers; each advertisement PDF states the opening and closing
//          date of the online application.
//  KPSC    kpsc.karnataka.gov.in/en         headlines: "Notification for …",
//          "Link to apply online for …", "extension of date till DD-MM-YYYY
//          …", "Time table for … is published".
//  KEA     cetonline.karnataka.gov.in/kea/* one dated notice list per
//          recruitment (VAO, police constable, KSRP, land surveyor): the
//          notification, the application link, the admit card, the key
//          answers (exam held) and the provisional result.
//
// What a page does not say stays null. A date the source gives only as a
// notice's posting date is used only for the step that notice is about
// (the admit-card notice's date is the admit card's date), never as the
// exam date. Dates are IST midnight, like parseOfficialDate().
//
// Not parsed (no machine-readable official source reachable without a
// browser, or robots.txt forbids it): UPSC (Akamai 403), IBPS (TLS
// failure), RRB (script-rendered portal), MPSC (its data API is Disallowed
// in robots.txt), WBPSC / WBSSC / TGPSC (no connection), RBI (CAPTCHA),
// UPPSC (PDF-only notices without dates in the text).
// ═══════════════════════════════════════════════════════════
import * as cheerio from "cheerio";
import { liveBoardUrl } from "@/lib/exams/hand-read";
import type { OfficialExam } from "./exam-sources";

export const TNPSC_BASE = "https://tnpsc.gov.in";
export const TNPSC_HOME_URL = `${TNPSC_BASE}/home.aspx`;
export const TNPSC_ROOT_URL = `${TNPSC_BASE}/`;
export const NTA_BASE = "https://nta.ac.in";
export const DSSSB_BASE = "https://dsssb.delhi.gov.in";
export const KPSC_BASE = "https://kpsc.karnataka.gov.in";
export const KPSC_HOME_URL = `${KPSC_BASE}/en`;
export const KEA_BASE = "https://cetonline.karnataka.gov.in/kea";

// ── Small helpers ─────────────────────────────────────────────

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

/** IST midnight of a calendar date, or null when it is not a real date. */
export function istDate(year: number, month: number, day: number): Date | null {
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  const d = new Date(`${year}-${pad(month)}-${pad(day)}T00:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return null;
  // "31 Feb" rolls over: refuse it.
  const back = new Date(d.getTime() + 5.5 * 3_600_000);
  return back.getUTCDate() === day && back.getUTCMonth() + 1 === month ? d : null;
}

/** "11.08.2026", "04/11/2026", "07-09-2026" → IST midnight (first match in the text), or null. */
export function parseDmy(text: string): Date | null {
  const m = /\b(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(20\d{2})\b/.exec(text);
  return m ? istDate(Number(m[3]), Number(m[2]), Number(m[1])) : null;
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

/** "08 October 2026", "8 Oct. 2026", "15 Ju ly , 2026" → IST midnight, or null. */
export function parseLongDate(text: string): Date | null {
  const m = /\b(\d{1,2})\s*(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?\s*,?\s*(20\d{2})\b/.exec(text.replace(/([A-Za-z])\s(?=[a-z]{1,3}\b)/g, "$1"));
  if (!m) return null;
  const mon = MONTHS[m[2].slice(0, 4).toLowerCase()] ?? MONTHS[m[2].slice(0, 3).toLowerCase()];
  return mon ? istDate(Number(m[3]), mon, Number(m[1])) : null;
}

/** Text lines the PDF reader garbles with stray spaces ("202 6", "06 . 10 .2026") → one clean line. */
export function mendPdfLine(line: string): string {
  return clean(line)
    .replace(/(\d)\s*([./-])\s*(?=\d)/g, "$1$2")
    .replace(/\b(20)\s(\d\d)\b/g, "$1$2")
    .replace(/\b(20\d)\s(\d)\b/g, "$1$2");
}

const SMALL_WORDS = new Set(["and", "of", "in", "for", "the", "to", "at", "on", "a", "an"]);
const KEEP_UPPER = /^(I|II|III|IV|V|VI|VII|VIII|IX|X|IA|IIA|IB|ITI|OMR|CBT|UG|PG|NET|JEE|CUET|TNPSC|KPSC|NTA|UPSC|SSC|DSSSB|KEA|VAO|KSRP|IRB|KSISF|CAR|DAR|RPC|KK)$/;

/** "COMBINED CIVIL SERVICES EXAMINATION-II (GROUP-II AND IIA SERVICES)" → "Combined Civil Services Examination-II (Group-II and IIA Services)". */
export function titleCaseOfficial(text: string): string {
  const s = clean(text);
  // Already mixed case: the source's own capitalisation is kept.
  if (/[a-z]/.test(s)) return s;
  let first = true;
  return s.replace(/[A-Za-z]+/g, (w) => {
    const up = w.toUpperCase();
    const out = KEEP_UPPER.test(up) ? up : SMALL_WORDS.has(w.toLowerCase()) && !first ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase();
    first = false;
    return out;
  });
}

/** Skeleton of an exam from one source, every fact null until the source gives it. */
function blank(body: string, department: string, title: string, shortName: string, pageUrl: string): OfficialExam {
  return {
    body,
    department,
    title,
    shortName,
    pageUrl,
    notificationUrl: null,
    notificationDate: null,
    startDate: null,
    endDate: null,
    examDate: null,
    admitCardDate: null,
    resultDate: null,
    examHeld: false,
    resultOut: false,
    ageLimit: null,
    applicationFee: null,
  };
}

/** Merge two reports of the same exam: facts the first lacks come from the second. */
export function mergeOfficialExam(a: OfficialExam, b: OfficialExam): OfficialExam {
  return {
    ...a,
    notificationUrl: a.notificationUrl ?? b.notificationUrl,
    notificationDate: a.notificationDate ?? b.notificationDate,
    startDate: a.startDate ?? b.startDate,
    endDate: a.endDate ?? b.endDate,
    examDate: a.examDate ?? b.examDate,
    admitCardDate: a.admitCardDate ?? b.admitCardDate,
    resultDate: a.resultDate ?? b.resultDate,
    examHeld: a.examHeld || b.examHeld,
    resultOut: a.resultOut || b.resultOut,
    admitCardOut: a.admitCardOut || b.admitCardOut,
    ageLimit: a.ageLimit ?? b.ageLimit,
    applicationFee: a.applicationFee ?? b.applicationFee,
    vacancies: a.vacancies ?? b.vacancies ?? null,
  };
}

/** Same exam reported twice (same shortName) → one record. Order is kept. */
export function mergeOfficialExams(list: OfficialExam[]): OfficialExam[] {
  const out = new Map<string, OfficialExam>();
  for (const e of list) {
    const prev = out.get(e.shortName);
    out.set(e.shortName, prev ? mergeOfficialExam(prev, e) : e);
  }
  return [...out.values()];
}

// ── TNPSC ─────────────────────────────────────────────────────

/** "COMBINED CIVIL SERVICES EXAMINATION-II (GROUP-II AND IIA SERVICES)" → "TNPSC Group II & IIA 2026". */
export function tnpscShortName(name: string, year: number): string {
  const g = /\bGROUP[\s-]*((?:IV|V?I{0,3}|IX|X)(?:A|B)?(?:\s*(?:AND|&)\s*(?:IV|V?I{1,3}|IX|X)(?:A|B)?)?)\b/i.exec(name);
  if (g && g[1].trim()) return `TNPSC Group ${g[1].trim().toUpperCase().replace(/\s*AND\s*/, " & ")} ${year}`;
  return `TNPSC ${titleCaseOfficial(name)} ${year}`;
}

/**
 * "COMBINED CIVIL SERVICES EXAMINATION-IV (GROUP-IV SERVICES)" → "… EXAMINATION (GROUP-IV SERVICES)": the numeral
 * after "Examination" repeats the group's, and left in it keeps the exam key from matching the stored row.
 */
export function tnpscDisplayName(name: string): string {
  return clean(name.replace(/(EXAMINATION)\s*-?\s*[IVX]+(?=\s*\(\s*GROUP)/i, "$1"));
}

interface TnpscItem {
  name: string;
  notificationNo: string;
  year: number;
  notificationDate: Date | null;
  examDate: Date | null;
  hallTicket: boolean;
  isNotificationRelease: boolean;
  url: string;
}

/** Exam name inside an announcement title: "COMBINED … SERVICES)" up to ", VIDE" / "(NOTIFICATION NO". */
function tnpscExamName(title: string): string | null {
  const m = /\b(COMBINED\b[\s\S]*?)(?=,?\s*VIDE\b|\s*\(\s*NOTIFICATION\b|\s+NOTIFICATION\s+NO\b)/i.exec(title);
  return m ? clean(m[1]).replace(/[,.\s]+$/, "") : null;
}

/**
 * TNPSC home page → one exam per 2026+ notification number named in an
 * announcement that says the notification was published, the exam is
 * scheduled, or the hall ticket can be downloaded. Tenders, counselling,
 * results and notifications of earlier years are ignored.
 */
export function parseTnpscAnnouncements(html: string, now: Date): OfficialExam[] {
  const $ = cheerio.load(html);
  const items: TnpscItem[] = [];
  $("li.event").each((_, li) => {
    const a = $(li).find(".event-title a").first();
    const title = clean(a.text());
    if (!title || /\bTENDER\b/i.test(title)) return;
    const no = /NOTIFICATION\s+NO\.?\s*(\d{1,2})\s*\/\s*(20\d{2})/i.exec(title);
    if (!no) return;
    const year = Number(no[2]);
    if (year < now.getUTCFullYear()) return;
    const isRelease = /PUBLICATION OF NOTIFICATION/i.test(title);
    const scheduled = /SCHEDULED TO BE HELD\s+(?:ON|FROM)\s+([\d./\s]+)/i.exec(title);
    const hall = /HALL\s+TICKET/i.test(title);
    if (!isRelease && !scheduled && !hall) return;
    const name = tnpscExamName(title);
    if (!name) return;
    const dated = /DATED\s*[.:]?\s*(\d{1,2}\.\d{1,2}\.20\d{2})/i.exec(title.slice(no.index));
    items.push({
      name,
      notificationNo: `${no[1].padStart(2, "0")}/${year}`,
      year,
      notificationDate: dated ? parseDmy(dated[1]) : null,
      examDate: scheduled ? parseDmy(scheduled[1]) : null,
      hallTicket: hall && !isRelease,
      isNotificationRelease: isRelease,
      url: TNPSC_HOME_URL,
    });
  });

  const byNo = new Map<string, OfficialExam>();
  for (const it of items) {
    // The year goes in the title: TNPSC's names carry none, and the exam key needs it to match the stored row.
    const title = `${titleCaseOfficial(tnpscDisplayName(it.name))} ${it.year}`;
    const exam = blank("TNPSC", "Tamil Nadu Public Service Commission", title, tnpscShortName(it.name, it.year), it.url);
    exam.level = "state";
    exam.stateSlug = "tamil-nadu";
    exam.category = "STATE_PSC";
    exam.notificationDate = it.notificationDate;
    exam.examDate = it.examDate;
    exam.admitCardOut = it.hallTicket;
    const prev = byNo.get(it.notificationNo);
    byNo.set(it.notificationNo, prev ? mergeOfficialExam(prev, exam) : exam);
  }
  // A headline that names an exam but gives no date says nothing worth writing.
  return [...byNo.values()].filter((e) => e.notificationDate || e.examDate);
}

export interface TnpscRootNotice {
  title: string;
  notificationNo: string;
  year: number;
  pdfUrl: string;
}

/** tnpsc.gov.in root page → the newest notifications it links (title, number, English PDF). */
export function parseTnpscRoot(html: string): TnpscRootNotice[] {
  const $ = cheerio.load(html);
  const out: TnpscRootNotice[] = [];
  // The page lists "<title> (Notification No. 11/2026)" followed by "English version" links.
  const lines: Array<{ text: string; href: string | null }> = [];
  $("a, p, div, span, li, td, h1, h2, h3, h4").each((_, el) => {
    if ($(el).children("a, p, div, span, li, td").length) return;
    const t = clean($(el).text());
    if (t) lines.push({ text: t, href: $(el).is("a") ? ($(el).attr("href") ?? null) : null });
  });
  let pending: { title: string; no: string; year: number } | null = null;
  for (const l of lines) {
    const no = /\(\s*Notification\s+No\.?\s*(\d{1,2})\s*\/\s*(20\d{2})\s*\)/i.exec(l.text);
    if (no && /COMBINED|EXAMINATION/i.test(l.text)) {
      pending = { title: clean(l.text.slice(0, no.index)), no: `${no[1].padStart(2, "0")}/${no[2]}`, year: Number(no[2]) };
      continue;
    }
    if (pending && l.href && /english/i.test(l.text) && /\.pdf($|\?)/i.test(l.href)) {
      out.push({ title: pending.title, notificationNo: pending.no, year: pending.year, pdfUrl: new URL(l.href, TNPSC_BASE + "/").toString() });
      pending = null;
    }
  }
  return out;
}

export interface TnpscNotificationDates {
  notificationDate: Date | null;
  startDate: Date | null;
  endDate: Date | null;
  examDate: Date | null;
}

/** The "Important Dates and Time" lines of a TNPSC notification PDF. */
export function parseTnpscNotificationLines(lines: string[]): TnpscNotificationDates {
  const out: TnpscNotificationDates = { notificationDate: null, startDate: null, endDate: null, examDate: null };
  for (const raw of lines) {
    const l = mendPdfLine(raw);
    const date = (re: RegExp) => {
      const m = re.exec(l);
      return m ? parseDmy(m[1]) : null;
    };
    out.notificationDate = out.notificationDate ?? date(/^Date of Notification\D*?(\d{1,2}\.\d{1,2}\.20\d{2})/i);
    out.startDate = out.startDate ?? date(/^Date of commencement of receiving\D*?(\d{1,2}\.\d{1,2}\.20\d{2})/i);
    out.endDate = out.endDate ?? date(/^Last date and time for submission\D*?(\d{1,2}\.\d{1,2}\.20\d{2})/i);
    out.examDate = out.examDate ?? date(/^Date and time of examination\D*?(\d{1,2}\.\d{1,2}\.20\d{2})/i);
  }
  return out;
}

// ── NTA ───────────────────────────────────────────────────────

export interface NtaNotice {
  title: string;
  url: string;
  /** From the file name Notice_YYYYMMDDhhmmss.pdf (NTA's own stamp). */
  postedOn: Date | null;
}

/** nta.ac.in home page → the "Latest @ NTA" notices (title + PDF). */
export function parseNtaNotices(html: string): NtaNotice[] {
  const $ = cheerio.load(html);
  const out: NtaNotice[] = [];
  const seen = new Set<string>();
  $("p").each((_, p) => {
    const a = $(p).find('a[href*="/Download/Notice/"]').first();
    const title = clean($(p).find("content").first().text().replace(/ /g, " "));
    const href = a.attr("href");
    if (!title || !href || seen.has(href)) return;
    seen.add(href);
    const stamp = /Notice_(\d{4})(\d{2})(\d{2})\d*\.pdf/i.exec(href);
    out.push({
      title,
      url: new URL(href, NTA_BASE + "/").toString(),
      postedOn: stamp ? istDate(Number(stamp[1]), Number(stamp[2]), Number(stamp[3])) : null,
    });
  });
  return out;
}

/** "…for UGC-NET December 2026 examination – reg" → "UGC-NET December 2026"; null for anything that is not an application call for a named exam. */
export function ntaExamName(title: string): string | null {
  if (!/\b(inviting|opening of)\b/i.test(title) || !/\b(application|registration)\b/i.test(title)) return null;
  const all = [...title.matchAll(/\bfor\s+((?:the\s+)?[A-Z][A-Za-z0-9()./&\- ]*?\b20\d{2})\b/g)];
  const last = all[all.length - 1];
  if (!last) return null;
  const name = clean(last[1]).replace(/^the\s+/i, "");
  // Needs an acronym-looking exam name (UGC-NET, CUET, JEE, NEET, NCET …), not "Online Application Form for Study Webs".
  return /\b[A-Z]{3,}[A-Z\- ]*|\bJEE\b/.test(name) && /\b(NET|CUET|JEE|NEET|NCET|AIAPGET|GAT|CMAT|NCHM)\b/.test(name) ? name : null;
}

export interface NtaSchedule {
  startDate: Date | null;
  endDate: Date | null;
  examDate: Date | null;
}

/** The schedule table lines of an NTA public notice ("Submission of Online Application Form 08 October 2026 to 28 October 2026"). */
export function parseNtaScheduleLines(lines: string[]): NtaSchedule {
  const out: NtaSchedule = { startDate: null, endDate: null, examDate: null };
  for (const raw of lines) {
    const l = mendPdfLine(raw);
    const app = /^Submission of Online Application Form\s+(.+?)\s+to\s+(.+?)(?:\s*\(|$)/i.exec(l);
    if (app && !out.startDate) {
      out.startDate = parseLongDate(app[1]);
      out.endDate = parseLongDate(app[2]);
    }
    const ex = /^Date of Examination\s+(.+?)(?:\s+to\s+(.+?))?(?:\s*\(|$)/i.exec(l);
    if (ex && !out.examDate) out.examDate = parseLongDate(ex[1]);
  }
  return out;
}

/** An NTA application notice + its schedule lines → the exam, or null when the notice carries no schedule. */
export function ntaExamFromNotice(notice: NtaNotice, lines: string[]): OfficialExam | null {
  const name = ntaExamName(notice.title);
  if (!name) return null;
  const s = parseNtaScheduleLines(lines);
  if (!s.startDate || !s.endDate) return null;
  const e = blank("NTA", "National Testing Agency", name, `NTA ${name}`, NTA_BASE + "/");
  e.category = "CENTRAL";
  e.notificationUrl = notice.url;
  e.notificationDate = notice.postedOn;
  e.startDate = s.startDate;
  e.endDate = s.endDate;
  e.examDate = s.examDate;
  return e;
}

// ── DSSSB ─────────────────────────────────────────────────────

export interface DsssbAdvertisement {
  adNo: string;
  title: string;
  detailUrl: string;
  postedOn: Date | null;
}

/** dsssb.delhi.gov.in home → the vacancy notices / advertisements it lists (newest first as listed). */
export function parseDsssbHome(html: string): DsssbAdvertisement[] {
  const $ = cheerio.load(html);
  const out: DsssbAdvertisement[] = [];
  const seen = new Set<string>();
  const add = (title: string, href: string | undefined, dateText: string) => {
    const t = clean(title);
    const no = /VACANCY\s+NOTICE\s*\/?\s*ADVERTISEMENT\s+NO\.?\s*(\d{1,2})\s*\/\s*(20\d{2})/i.exec(t);
    if (!no || !href) return;
    const adNo = `${no[1].padStart(2, "0")}/${no[2]}`;
    const url = new URL(href, DSSSB_BASE + "/").toString();
    if (seen.has(adNo)) return;
    seen.add(adNo);
    out.push({ adNo, title: t, detailUrl: url, postedOn: parseDmy(dateText) });
  };
  $(".notification-view").each((_, d) => {
    const li = $(d).closest("li");
    add($(d).find(".tab-title").text(), li.find("a.tab-view").attr("href"), $(d).find(".tab-date").text());
  });
  $("a.gif-icon").each((_, a) => add($(a).text(), $(a).attr("href"), ""));
  return out;
}

/** An advertisement's detail page → its PDF link (absolute), or null. */
export function parseDsssbAdvertisementPage(html: string): string | null {
  const $ = cheerio.load(html);
  const a = $("a[href$='.pdf']")
    .filter((_, x) => /circulars-orders/i.test($(x).attr("href") ?? ""))
    .first();
  const href = a.attr("href");
  return href ? new URL(href, DSSSB_BASE + "/").toString() : null;
}

export interface DsssbWindow {
  startDate: Date | null;
  endDate: Date | null;
}

/** "Opening Date … : - 13/10/2026" and "Closing Date … : - 11/11/2026" from the advertisement PDF's lines. */
export function parseDsssbAdvertisementLines(lines: string[]): DsssbWindow {
  const out: DsssbWindow = { startDate: null, endDate: null };
  for (const raw of lines) {
    const l = mendPdfLine(raw);
    const open = /^Opening Date\b[^:]*:\s*-?\s*(\d{1,2}\/\d{1,2}\/20\d{2})/i.exec(l);
    const close = /^Closing Date\b[^:]*:\s*-?\s*(\d{1,2}\/\d{1,2}\/20\d{2})/i.exec(l);
    if (open && !out.startDate) out.startDate = parseDmy(open[1]);
    if (close && !out.endDate) out.endDate = parseDmy(close[1]);
  }
  return out;
}

/** An advertisement and its window → the exam (a recruitment drive; exam dates are announced later per post code). */
export function dsssbExamFromAdvertisement(ad: DsssbAdvertisement, pdfUrl: string | null, win: DsssbWindow): OfficialExam {
  const [num, year] = ad.adNo.split("/");
  const named = /ADVERTISEMENT\s+NO\.?\s*\d+\s*\/\s*20\d{2}\s*[:\-–]?\s*(.+)$/i.exec(ad.title)?.[1];
  const title = named ? `DSSSB Advertisement ${ad.adNo}: ${titleCaseOfficial(named)}` : `DSSSB Advertisement ${ad.adNo}`;
  const e = blank("DSSSB", "Delhi Subordinate Services Selection Board", title, `DSSSB Advertisement ${num}/${year}`, ad.detailUrl);
  e.level = "state";
  e.stateSlug = "delhi";
  e.category = "STATE_PSC";
  e.notificationUrl = pdfUrl;
  e.notificationDate = ad.postedOn;
  e.startDate = win.startDate;
  e.endDate = win.endDate;
  return e;
}

// ── KPSC ──────────────────────────────────────────────────────

const KPSC_STOP = new Set(["the", "post", "posts", "for", "and", "online", "application", "notification", "karnataka"]);

function kpscTokens(text: string): Set<string> {
  const out = new Set<string>();
  for (const w of text.toLowerCase().match(/[a-z]{5,}|20\d{2}-\d{2}/g) ?? []) if (!KPSC_STOP.has(w)) out.add(w);
  // "Probrationers" is how KPSC spelt it once: compare on the first 8 letters.
  return new Set([...out].map((w) => (/^[a-z]+$/.test(w) ? w.slice(0, 8) : w)));
}

function kpscSameRecruitment(a: string, b: string): boolean {
  const ta = kpscTokens(a);
  const tb = kpscTokens(b);
  let shared = 0;
  let sharedYear = false;
  for (const t of ta) {
    if (!tb.has(t)) continue;
    shared++;
    if (/^20\d{2}-\d{2}$/.test(t)) sharedYear = true;
  }
  return shared >= 3 || (shared >= 2 && sharedYear);
}

/** KPSC English home page → one exam per "Notification for … is published" headline, with what the other headlines add. */
export function parseKpscHome(html: string): OfficialExam[] {
  const $ = cheerio.load(html);
  const headlines: Array<{ text: string; href: string }> = [];
  const seen = new Set<string>();
  $("a").each((_, a) => {
    const text = clean($(a).text());
    const href = $(a).attr("href") ?? "";
    if (!text || !href || seen.has(text)) return;
    seen.add(text);
    headlines.push({ text, href: liveBoardUrl(new URL(href, KPSC_BASE + "/").toString()) });
  });

  const exams: Array<{ exam: OfficialExam; subject: string }> = [];
  for (const h of headlines) {
    const n = /^Notification for\s+(?:the post of\s+)?(.+?)\s+(?:is\s+)?published\.?$/i.exec(h.text);
    if (!n || /withdraw|cancel/i.test(h.text)) continue;
    const subject = n[1].replace(/\s+&\s*,/g, ",").replace(/\s{2,}/g, " ");
    const e = blank("KPSC", "Karnataka Public Service Commission", subject, `KPSC ${subject}`, h.href);
    e.level = "state";
    e.stateSlug = "karnataka";
    e.category = "STATE_PSC";
    e.notificationUrl = h.href;
    exams.push({ exam: e, subject });
  }
  for (const h of headlines) {
    const ext = /extension of date till\s+(\d{1,2}-\d{1,2}-20\d{2})\s+for submission of online application for the post of\s+(.+?)\s+is published/i.exec(h.text);
    if (!ext) continue;
    const target = exams.find((x) => kpscSameRecruitment(x.subject, ext[2]));
    if (target) target.exam.endDate = parseDmy(ext[1]);
  }
  return exams.map((x) => x.exam);
}

// ── KEA ───────────────────────────────────────────────────────

/** One recruitment page of KEA that the job reads. Titles are ours (English); dates are KEA's. */
export interface KeaRecruitment {
  page: string;
  title: string;
  shortName: string;
  cadre: "RPC" | "KK" | "both";
  /** Key in the verified calendar table (src/data/verified-exam-dates.ts). */
  calendarKey: string | null;
  /** A notice belongs to this recruitment when its file lives in this folder … */
  folder: string;
  /** … or its text names the post (KEA pages also list notices of other recruitments). */
  hint: RegExp;
}

export const KEA_RECRUITMENTS: KeaRecruitment[] = [
  { page: "vaorpc2026", folder: "vaorpc2026", hint: /VAO|ಗ್ರಾಮ ಆಡಳಿತ/, title: "Village Administrative Officer (VAO) Recruitment 2026: Rest of Karnataka (RPC) cadre", shortName: "KEA VAO 2026 RPC", cadre: "RPC", calendarKey: "kea:vao:RPC" },
  { page: "vaokk2026", folder: "vaokk2026", hint: /VAO|ಗ್ರಾಮ ಆಡಳಿತ/, title: "Village Administrative Officer (VAO) Recruitment 2026: Kalyana Karnataka (KK) cadre", shortName: "KEA VAO 2026 KK", cadre: "KK", calendarKey: "kea:vao:KK" },
  { page: "cpcrpc2026", folder: "cpcrpc2026", hint: /KEA_CPC|ಪೊಲೀಸ್ ಕಾನ್‌?ಸ್ಟೆ?ಬಲ್|ಪೊಲೀಸ್ ಕಾನ್ಸ್‌ಟೇಬಲ್|Civil Police/, title: "Civil Police Constable Recruitment 2026 (RPC and KK cadres)", shortName: "KEA Civil Police Constable 2026", cadre: "both", calendarKey: null },
  { page: "kisrpc2026", folder: "kisrpc2026", hint: /KSRP|IRB|KSISF/, title: "Police Constable (KSRP, IRB, KSISF) Recruitment 2026: Rest of Karnataka (RPC) cadre", shortName: "KEA KSRP IRB KSISF Constable 2026 RPC", cadre: "RPC", calendarKey: "kea:ksrp:both" },
  { page: "landrpc2026", folder: "landrpc2026", hint: /ಭೂ ಮಾಪಕ|Surveyor/i, title: "Land Surveyor Recruitment 2026: Rest of Karnataka (RPC) cadre", shortName: "KEA Land Surveyor 2026 RPC", cadre: "RPC", calendarKey: "kea:surveyor:RPC" },
];

export interface KeaNotice {
  text: string;
  url: string;
  date: Date | null;
}

/** A KEA recruitment page → its dated notices ("… - 06/10/2026" with a link), newest first as listed. */
export function parseKeaNotices(html: string): KeaNotice[] {
  const $ = cheerio.load(html);
  const out: KeaNotice[] = [];
  $("a[id^='lnk']").each((_, a) => {
    const text = clean($(a).text());
    const href = $(a).attr("href");
    if (!text || !href || !/^https?:/i.test(href)) return;
    out.push({ text, url: href, date: parseDmy(text) });
  });
  return out;
}

const KN_KANNADA_TEST = /ಕನ್ನಡ ಭಾಷಾ|ಕಡ್ಡಾಯ ಕನ್ನಡ/;
const KN_APPLICATION_LINK = /ಅರ್ಜಿ[^.]*ಲಿಂಕ್/;
const KN_NOT_APPLICATION = /ವಿಸ್ತರಣೆ|ಶುಲ್ಕ|ತಿದ್ದುಪಡಿ|ಆಕ್ಷೇಪಣೆ|ಕೀ|ಫಲಿತಾಂಶ|ಪ್ರವೇಶ/;
const KN_NOTIFICATION = /ಅಧಿಸೂಚನೆ/;
const KN_ADMIT = /ಪ್ರವೇಶ ಪತ್ರ/;
const KN_KEY = /ಕೀ[\s-]*ಉತ್ತರ/;
const KN_RESULT = /ಫಲಿತಾಂಶ|ಆಯ್ಕೆ ಪಟ್ಟಿ/;

const earliest = (a: Date | null, b: Date | null) => (a && b ? (a < b ? a : b) : (a ?? b));
const latest = (a: Date | null, b: Date | null) => (a && b ? (a > b ? a : b) : (a ?? b));

/**
 * A recruitment's notice list → the steps KEA has published, each dated by
 * the notice that announced it. Notices about the compulsory Kannada test
 * (a separate exam) are ignored. No notice → no date.
 */
export function keaExamFromNotices(rec: KeaRecruitment, notices: KeaNotice[], calendar: { examDate: Date | null; sourceUrl: string } | null): OfficialExam {
  const pageUrl = `${KEA_BASE}/${rec.page}.aspx`;
  const e = blank("KEA", "Karnataka Examinations Authority", rec.title, rec.shortName, pageUrl);
  e.level = "state";
  e.stateSlug = "karnataka";
  e.category = "STATE_PSC";
  let notificationFrom: Date | null = null;
  for (const n of notices) {
    if (KN_KANNADA_TEST.test(n.text)) continue;
    if (!n.url.includes(`/${rec.folder}/`) && !rec.hint.test(`${n.text} ${n.url}`)) continue;
    if (KN_RESULT.test(n.text)) {
      e.resultOut = true;
      e.examHeld = true;
      e.resultDate = latest(e.resultDate, n.date);
    } else if (KN_KEY.test(n.text)) {
      e.examHeld = true;
    } else if (KN_ADMIT.test(n.text)) {
      e.admitCardDate = earliest(e.admitCardDate, n.date);
    } else if (KN_APPLICATION_LINK.test(n.text) && !KN_NOT_APPLICATION.test(n.text)) {
      e.startDate = earliest(e.startDate, n.date);
    } else if (KN_NOTIFICATION.test(n.text) && !KN_NOT_APPLICATION.test(n.text)) {
      e.notificationDate = earliest(e.notificationDate, n.date);
      // The notification itself is the earliest one, and only a file counts as "the notice".
      if (n.date && /\.pdf($|\?)/i.test(n.url) && (!notificationFrom || n.date < notificationFrom)) {
        notificationFrom = n.date;
        e.notificationUrl = n.url;
      }
    }
  }
  if (calendar?.examDate) e.examDate = calendar.examDate;
  return e;
}
