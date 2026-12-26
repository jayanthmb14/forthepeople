/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The rules of the "Holidays 2027" page, without any drawing: which name each
// line of a government list gets, the free days in a row, the next holiday and
// the calendar file. Pure, unit tested in tests/holidays.test.ts.

/**
 * What the governments print → the key of the name on our page ("name.<key>"
 * in page_holidays). The same festival has one key; "A / B" on one line is two.
 */
const KEYS: Record<string, string[]> = {
  "New Year's Day": ["new-year"],
  "Birthday of Swami Vivekananda": ["vivekananda"],
  "Makara Sankranti / Uttarayana Punya Kala": ["sankranti"],
  "Pongal": ["pongal"],
  "Thiruvalluvar Day": ["thiruvalluvar"],
  "Uzhavar Thirunal": ["uzhavar"],
  "Thai Poosam": ["thai-poosam"],
  "Netaji's Birthday": ["netaji"],
  "Republic Day": ["republic"],
  "Saraswati Puja (Sree Panchami)": ["saraswati"],
  "Chhatrapati Shivaji Maharaj Jayanti": ["shivaji"],
  "Shivaratri": ["shivaratri"],
  "Maha Shivaratri": ["shivaratri"],
  "Maha Shivratri": ["shivaratri"],
  "Id-ul-Fitr": ["id-fitr"],
  "Eid-Ul-Fitr": ["id-fitr"],
  "Ramzan (Idu'l Fitr)": ["id-fitr"],
  "Ramzan Id (Id-ul-Fitr)": ["id-fitr"],
  "Khutub-e-Ramzan": ["id-fitr"],
  "Doljatra": ["doljatra"],
  "Holi": ["holi"],
  "Holi (day after Doljatra)": ["holi"],
  "Holi (second day)": ["holi-second"],
  "Good Friday": ["good-friday"],
  "Ugadi Festival": ["ugadi"],
  "Telugu New Year's Day": ["telugu-new-year"],
  "Gudi Padwa": ["gudi-padwa"],
  "Birthday of Dr. B. R. Ambedkar": ["ambedkar"],
  "Dr. B.R. Ambedkar Jayanthi": ["ambedkar"],
  "Dr. Babasaheb Ambedkar Jayanti": ["ambedkar"],
  "Tamil New Year's Day / Dr. B.R. Ambedkar's Birthday": ["tamil-new-year", "ambedkar"],
  "Bengali New Year's Day (Nababarsha)": ["bengali-new-year"],
  "Ram Navami": ["ram-navami"],
  "Mahavir Jayanti": ["mahavir"],
  "Mahaveer Jayanthi": ["mahavir"],
  "Mahavir Janma Kalyanak": ["mahavir"],
  "May Day": ["may-day"],
  "May Day (Labour Day)": ["may-day"],
  "Maharashtra Day": ["maharashtra-day"],
  "Id-ul-Zuha (Bakrid)": ["bakrid"],
  "Id-Ud-Zoha (Bakrid)": ["bakrid"],
  "Bakri Id (Id-ul-Zuha)": ["bakrid"],
  "Bakrid (Idul Zuha)": ["bakrid"],
  "Bakrid": ["bakrid"],
  "Budha Purnima": ["buddha"],
  "Buddha Purnima": ["buddha"],
  "Muharram": ["muharram"],
  "Last Day of Moharam": ["muharram"],
  "Rathayatra": ["rathayatra"],
  "Birthday of Dr. Syama Prasad Mookerjee": ["mookerjee"],
  "Independence Day": ["independence"],
  "Parsi New Year (Shahenshahi)": ["parsi-new-year"],
  "Id-e-Milad": ["milad"],
  "Milad-un-Nabi or Id-e-Milad": ["milad"],
  "Milad-un-Nabi (Prophet's Birthday)": ["milad"],
  "Rakhi Bandhan": ["rakhi"],
  "Janmashtami (Vaishnav)": ["janmashtami"],
  "Janmastami": ["janmashtami"],
  "Krishna Jayanthi": ["janmashtami"],
  "Ganesh Chaturthi": ["ganesh"],
  "Vinayakar Chathurthi": ["ganesh"],
  "Varasiddhi Vinayaka Vrata": ["ganesh"],
  "Viswakarma Puja": ["viswakarma"],
  "Mahalaya": ["mahalaya"],
  "Mahalaya Amavasye": ["mahalaya"],
  "Mahatma Gandhi's Birthday": ["gandhi"],
  "Mahatma Gandhi Jayanti": ["gandhi"],
  "Gandhi Jayanthi": ["gandhi"],
  "Birthday of Gandhiji": ["gandhi"],
  "Durga Puja, Maha Shashthi": ["durga-6"],
  "Durga Puja, Maha Saptami": ["durga-7"],
  "Durga Puja, Maha Astami": ["durga-8"],
  "Durga Puja, Maha Nabami": ["durga-9"],
  "Additional day for Durga Puja": ["durga-extra"],
  "Ayutha Pooja": ["ayudha"],
  "Vijaya Dasami": ["dussehra"],
  "Dussehra (Vijaya Dashmi)": ["dussehra"],
  "Dussehra (Vijayadashami)": ["dussehra"],
  "Maharishi Valmiki's Birthday": ["valmiki"],
  "Valmiki Jayanthi": ["valmiki"],
  "Lakshmi Puja": ["lakshmi"],
  "Kali Puja": ["kali"],
  "Additional day for Kali Puja": ["kali-extra"],
  "Naraka Chaturdashi": ["naraka"],
  "Deepavali": ["diwali"],
  "Diwali (Deepavali)": ["diwali"],
  "Diwali Amavasya (Lakshmi Pujan)": ["diwali-lakshmi"],
  "Diwali (Balipratipada)": ["diwali-bali"],
  "Bhaubeej": ["bhaubeej"],
  "Kannada Rajyosthava": ["rajyotsava"],
  "Chhat Puja": ["chhat"],
  "Additional day for Chhat Puja": ["chhat-extra"],
  "Guru Nanak's Birthday": ["guru-nanak"],
  "Guru Nanak Jayanti": ["guru-nanak"],
  "Birthday of Birsa Munda": ["birsa"],
  "Kanakadasa Jayanthi": ["kanakadasa"],
  "Christmas": ["christmas"],
  "Christmas Day": ["christmas"],
};

/** Days of a few districts that are not on this site (North Bengal; Darjeeling and Kalimpong). */
const ELSEWHERE = new Set(["Birthday of Bir Chilarai", "Birthday of Poet Bhanu Bhakt"]);

/** The date follows the sighting of the moon. */
const MOON = new Set(["id-fitr", "bakrid", "muharram", "milad"]);
export const followsMoon = (name: string) => MOON.has(name);

export const NAME_KEYS = [...new Set(Object.values(KEYS).flat())];

/** One date of the list; two festivals can share it. */
export interface Holiday {
  /** 2027-01-15 */
  date: string;
  names: string[];
  /** One of the names follows the moon; followsMoon() says which. */
  moon: boolean;
}

/** Free days in a row, Saturday and Sunday counted as free. */
export interface LongWeekend {
  days: { date: string; holiday: boolean }[];
  names: string[];
  /** The row falls apart if the moon moves one of its days. */
  moon: boolean;
}

const DAY = 86_400_000;
const at = (date: string) => Date.parse(`${date}T00:00:00Z`);
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** 0 = Sunday. */
export const weekday = (date: string) => new Date(at(date)).getUTCDay();
export const addDays = (date: string, n: number) => iso(at(date) + n * DAY);
export const daysBetween = (from: string, to: string) => Math.round((at(to) - at(from)) / DAY);
export const isWeekday = (date: string) => weekday(date) % 6 !== 0;

/** The day it is in India. */
export const todayInIndia = (now: number) => iso(now + 5.5 * 3_600_000);

/** The rows of one government's list as dates in order. A name we have no words for stops the build. */
export function toHolidays(rows: readonly { label: string; value: number | string }[]): Holiday[] {
  const byDate = new Map<string, Holiday>();
  for (const r of rows) {
    if (ELSEWHERE.has(r.label)) continue;
    const keys = KEYS[r.label];
    if (!keys) throw new Error(`holidays: no name for "${r.label}"`);
    const date = String(r.value);
    const day = byDate.get(date) ?? { date, names: [], moon: false };
    for (const k of keys) if (!day.names.includes(k)) day.names.push(k);
    day.moon ||= keys.some(followsMoon);
    byDate.set(date, day);
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Three or more free days in a row that a holiday from Monday to Friday makes. */
export function longWeekends(holidays: readonly Holiday[]): LongWeekend[] {
  const byDate = new Map(holidays.map((h) => [h.date, h]));
  const free = (d: string) => byDate.has(d) || !isWeekday(d);
  const out: LongWeekend[] = [];
  let end = "";
  for (const h of holidays) {
    if (h.date <= end || !isWeekday(h.date)) continue;
    let first = h.date;
    while (free(addDays(first, -1))) first = addDays(first, -1);
    const days: LongWeekend["days"] = [];
    for (let d = first; free(d); d = addDays(d, 1)) days.push({ date: d, holiday: byDate.has(d) });
    end = days[days.length - 1].date;
    if (days.length < 3) continue;
    // Only a weekday that hangs on the moon can break the row.
    const names = days.flatMap((d) => byDate.get(d.date)?.names ?? []);
    const moon = days.some((d) => isWeekday(d.date) && byDate.get(d.date)?.names.every(followsMoon));
    out.push({ days, names: [...new Set(names)], moon });
  }
  return out;
}

/** A line of a calendar file: special characters escaped, folded at 75 bytes as the format asks. */
function line(name: string, text: string): string {
  const full = `${name}:${text.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1")}`;
  const bytes = new TextEncoder();
  const parts: string[] = [""];
  let size = 0;
  for (const ch of full) {
    const n = bytes.encode(ch).length;
    if (size + n > 73) {
      parts.push("");
      size = 0;
    }
    parts[parts.length - 1] += ch;
    size += n;
  }
  return parts.join("\r\n ");
}

/** The days as an .ics file that phone and computer calendars open; whole-day entries, no alarms. */
export function toIcs({ title, id, days, made }: { title: string; /** Names the list in each entry's id, such as "karnataka". */ id: string; days: { date: string; name: string; note?: string }[]; made: Date }): string {
  const compact = (d: string) => d.replaceAll("-", "");
  const stamp = `${made.toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ForThePeople.in//Holidays//EN",
    line("X-WR-CALNAME", title),
    ...days.flatMap((d) => [
      "BEGIN:VEVENT",
      `UID:${d.date}-${id}@forthepeople.in`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(d.date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(d.date, 1))}`,
      line("SUMMARY", d.name),
      ...(d.note ? [line("DESCRIPTION", d.note)] : []),
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
