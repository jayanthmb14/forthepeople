/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Dates and times in the reader's language (pure; server and client). A thin
// layer over Intl.DateTimeFormat for the two Indian languages, where CLDR
// does not write what a person writes:
//
//   kn { day, month: "short", year }  "ಸೆಪ್ಟೆಂ 27,2026"  →  "27 ಸೆಪ್ಟೆಂಬರ್ 2026"
//   hi { day, month: "short", year }  "27 सित॰ 2026"      →  "27 सितंबर 2026"
//   kn time                            "3:30 PM"           →  "ಮಧ್ಯಾಹ್ನ 3:30"
//   hi time                            "3:30 pm"           →  "दोपहर 3:30 बजे"
//
// So in Kannada and Hindi a date is day first with the full month name
// ("ಆಗ" for August also reads as the word "then"), a time carries the word
// for the part of the day instead of AM/PM, and a date with a time gets a
// comma: Intl's own "25 ಡಿಸೆಂಬರ್ ರಂದು 3:44 AM ಸಮಯಕ್ಕೆ" and "25 दिसंबर को
// 3:44 am बजे" cannot stand inside our sentences. The Hindi time ends in
// "बजे", so a sentence never adds "बजे", "पर" or "IST" after it.
// English is passed to Intl unchanged. Unit tested in tests/format-date.test.ts.

type Opts = Intl.DateTimeFormatOptions;

const DATE_FIELDS = ["weekday", "era", "year", "month", "day"] as const;
const TIME_FIELDS = ["dayPeriod", "hour", "minute", "second", "fractionalSecondDigits"] as const;

type DayPart = "morning" | "afternoon" | "evening" | "night";
const DAY_PART: Record<"kn" | "hi", Record<DayPart, string>> = {
  kn: { morning: "ಬೆಳಿಗ್ಗೆ", afternoon: "ಮಧ್ಯಾಹ್ನ", evening: "ಸಂಜೆ", night: "ರಾತ್ರಿ" },
  hi: { morning: "सुबह", afternoon: "दोपहर", evening: "शाम", night: "रात" },
};

/** "kn" or "hi" when this module writes the date itself, else null. */
function ownLang(intl: string): "kn" | "hi" | null {
  const m = /^(kn|hi)(-|$)/i.exec(intl);
  return m ? (m[1].toLowerCase() as "kn" | "hi") : null;
}

function dayPart(hour: number): DayPart {
  return hour >= 4 && hour < 12 ? "morning" : hour >= 12 && hour < 16 ? "afternoon" : hour >= 16 && hour < 20 ? "evening" : "night";
}

const clocks = new Map<string, Intl.DateTimeFormat>();
function hourMinute(d: Date, timeZone?: string): [number, number] {
  const key = timeZone ?? "";
  let fmt = clocks.get(key);
  if (!fmt) clocks.set(key, (fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone })));
  const [h, m] = fmt.format(d).split(":").map(Number);
  return [h, m];
}

/** Hour (0–23) and minute → "ಸಂಜೆ 5:30", "शाम 5:30 बजे", "5:30 pm". */
export function clockText(hour: number, minute: number, intl: string): string {
  const lang = ownLang(intl);
  if (!lang) {
    return new Intl.DateTimeFormat(intl, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(2023, 0, 1, hour, minute)));
  }
  const text = `${DAY_PART[lang][dayPart(hour)]} ${hour % 12 || 12}:${String(minute).padStart(2, "0")}`;
  return lang === "hi" ? `${text} बजे` : text;
}

/** Drop-in for `date.toLocaleTimeString(intl, opts)`; Kannada and Hindi as in `clockText`. */
export function formatTime(d: Date | string | number, intl: string, opts: Opts = {}): string {
  const date = new Date(d);
  if (!ownLang(intl) || Number.isNaN(date.getTime())) return date.toLocaleTimeString(intl, opts);
  return clockText(...hourMinute(date, opts.timeZone), intl);
}

/** Full month names, and dateStyle spelled out as fields. */
function ownOptions(opts: Opts): Opts | null {
  const o: Opts = { ...opts };
  if (o.timeStyle) return null; // leave date+time styles to Intl
  if (o.dateStyle && o.dateStyle !== "short") {
    const full = o.dateStyle === "full";
    delete o.dateStyle;
    Object.assign(o, { day: "numeric", month: "long", year: "numeric" }, full ? { weekday: "long" } : {});
  }
  if (o.month === "short" || o.month === "narrow") o.month = "long";
  return o;
}

/** A Kannada or Hindi date with a time: the time follows a comma. */
function commaTime(intl: string, o: Opts): { format: (d: Date | string | number) => string } | null {
  if (!TIME_FIELDS.some((k) => o[k] !== undefined)) return null;
  const time = (d: Date | string | number) => formatTime(d, intl, { timeZone: o.timeZone });
  if (!DATE_FIELDS.some((k) => o[k] !== undefined)) return { format: time };
  const dateOnly: Opts = { ...o };
  for (const k of TIME_FIELDS) delete dateOnly[k];
  delete dateOnly.hour12;
  delete dateOnly.hourCycle;
  const date = dateFormatter(intl, dateOnly);
  return { format: (d) => `${date.format(d)}, ${time(d)}` };
}

/** A formatter with Intl.DateTimeFormat's `format`; Kannada and Hindi as described above. */
export function dateFormatter(intl: string, opts: Opts = {}): { format: (d: Date | string | number) => string } {
  const o = ownLang(intl) ? ownOptions(opts) : null;
  if (!o) {
    const plain = new Intl.DateTimeFormat(intl, opts);
    return { format: (d) => plain.format(new Date(d)) };
  }
  const withTime = commaTime(intl, o);
  if (withTime) return withTime;
  const own = new Intl.DateTimeFormat(intl, o);
  const textMonth = o.month === "long";
  // Kannada CLDR puts the month first only when day, text month and year appear together.
  if (!(textMonth && o.day && o.year)) return { format: (d) => own.format(new Date(d)) };
  return {
    format: (d) => {
      const date = new Date(d);
      const parts = own.formatToParts(date);
      const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
      const weekday = part("weekday");
      return `${weekday ? `${weekday}, ` : ""}${part("day")} ${part("month")} ${part("year")}`;
    },
  };
}

/**
 * Drop-in for `date.toLocaleDateString(intl, opts)`: the same default
 * fields (numeric day/month/year when no date field is asked for), with
 * Kannada and Hindi written as described above.
 */
export function formatDate(d: Date | string | number, intl: string, opts: Opts = {}): string {
  const hasDate = opts.dateStyle !== undefined || opts.timeStyle !== undefined || DATE_FIELDS.some((k) => opts[k] !== undefined);
  const o: Opts = hasDate ? opts : { ...opts, year: "numeric", month: "numeric", day: "numeric" };
  return dateFormatter(intl, o).format(d);
}
