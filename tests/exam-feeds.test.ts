/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Per-source parsers (src/scraper/lib/exam-feeds.ts) run on fixtures cut from
// the real pages and PDFs read on 24 Oct 2026 (tests/fixtures/exams/). The
// expected dates were checked by eye against the same pages. A fact the
// source does not give stays null.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  KEA_RECRUITMENTS,
  dsssbExamFromAdvertisement,
  istDate,
  keaExamFromNotices,
  mendPdfLine,
  mergeOfficialExams,
  ntaExamFromNotice,
  ntaExamName,
  parseDmy,
  parseDsssbAdvertisementLines,
  parseDsssbAdvertisementPage,
  parseDsssbHome,
  parseKeaNotices,
  parseKpscHome,
  parseLongDate,
  parseNtaNotices,
  parseNtaScheduleLines,
  parseTnpscAnnouncements,
  parseTnpscNotificationLines,
  parseTnpscRoot,
  titleCaseOfficial,
  tnpscDisplayName,
  tnpscShortName,
} from "@/scraper/lib/exam-feeds";
import { officialExamStatus } from "@/scraper/lib/exam-sources";
import { sameExam } from "@/lib/dedupe/keys";

const fx = (name: string) => readFileSync(`tests/fixtures/exams/${name}`, "utf8");
const lines = (name: string) => fx(name).split("\n").filter(Boolean);
/** IST calendar day of a Date, "2026-10-06". */
const day = (d: Date | null) => (d ? new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10) : null);
const NOW = new Date("2026-10-24T12:00:00+05:30");

describe("date helpers", () => {
  it("reads the date styles the commissions use, as IST days", () => {
    expect(day(parseDmy("Notification No. 07/2026, DATED. 11.08.2026"))).toBe("2026-08-11");
    expect(day(parseDmy("extension of date till 07-09-2026"))).toBe("2026-09-07");
    expect(day(parseDmy("Closing Date : - 15/07/2026"))).toBe("2026-07-15");
    expect(day(parseLongDate("Submission 08 October 2026 to 28 October 2026"))).toBe("2026-10-08");
    expect(day(parseLongDate("15 Ju ly , 2026"))).toBe("2026-07-15");
  });

  it("refuses a date that does not exist", () => {
    expect(istDate(2026, 2, 31)).toBeNull();
    expect(parseDmy("31.02.2026")).toBeNull();
    expect(parseDmy("no date here")).toBeNull();
  });

  it("mends the stray spaces the PDF reader leaves in digits", () => {
    expect(mendPdfLine("Opening Date of Application: 06 /10/2026 ( 6 October, 2026)")).toContain("06/10/2026");
    expect(mendPdfLine("closing date i.e. 04/11/202 6 for")).toContain("04/11/2026");
    expect(mendPdfLine("Date of commencement of receiving application 06 . 10.2026")).toContain("06.10.2026");
  });

  it("title-cases an ALL-CAPS official name, keeping numerals and acronyms", () => {
    expect(titleCaseOfficial("COMBINED CIVIL SERVICES EXAMINATION-II (GROUP-II AND IIA SERVICES)")).toBe(
      "Combined Civil Services Examination-II (Group-II and IIA Services)",
    );
    expect(titleCaseOfficial("COMBINED TECHNICAL SERVICES EXAMINATION (DIPLOMA / ITI LEVEL)")).toBe("Combined Technical Services Examination (Diploma / ITI Level)");
    expect(titleCaseOfficial("Already Mixed Case")).toBe("Already Mixed Case");
  });
});

describe("TNPSC", () => {
  const exams = parseTnpscAnnouncements(fx("tnpsc-home-2026-10-24.html"), NOW);
  const byShort = (s: string) => exams.find((e) => e.shortName === s);

  it("builds the short name the seed rows already use, so rows are matched not duplicated", () => {
    expect(tnpscShortName("COMBINED CIVIL SERVICES EXAMINATION-II (GROUP-II AND IIA SERVICES)", 2026)).toBe("TNPSC Group II & IIA 2026");
    expect(tnpscShortName("COMBINED CIVIL SERVICES EXAMINATION-IV (GROUP-IV SERVICES)", 2026)).toBe("TNPSC Group IV 2026");
    expect(tnpscShortName("COMBINED CIVIL SERVICES EXAMINATION-I (GROUP-I SERVICES)", 2026)).toBe("TNPSC Group I 2026");
  });

  it("drops the repeated numeral after 'Examination' so the exam key can match the stored row", () => {
    expect(tnpscDisplayName("COMBINED CIVIL SERVICES EXAMINATION-IV (GROUP-IV SERVICES)")).toBe("COMBINED CIVIL SERVICES EXAMINATION (GROUP-IV SERVICES)");
    expect(tnpscDisplayName("COMBINED TECHNICAL SERVICES EXAMINATION (DIPLOMA / ITI LEVEL)")).toBe("COMBINED TECHNICAL SERVICES EXAMINATION (DIPLOMA / ITI LEVEL)");
    const e = parseTnpscAnnouncements(fx("tnpsc-home-2026-10-24.html"), NOW).find((x) => x.shortName === "TNPSC Group IV 2026")!;
    // The seed row "TNPSC Group IV (Combined Civil Services IV) 2026" and this exam answer to the same key.
    expect(sameExam({ title: "TNPSC Group IV (Combined Civil Services IV) 2026", shortName: null, organizingBody: null }, { title: e.title, shortName: e.shortName, organizingBody: e.body })).toBe(true);
  });

  it("reads Group II/IIA: notification 11 Aug, prelims 1 Nov, hall ticket out", () => {
    const e = byShort("TNPSC Group II & IIA 2026");
    expect(e?.title).toBe("Combined Civil Services Examination (Group-II and IIA Services) 2026");
    expect(day(e?.notificationDate ?? null)).toBe("2026-08-11");
    expect(day(e?.examDate ?? null)).toBe("2026-11-01");
    expect(e?.admitCardOut).toBe(true);
    expect(e?.level).toBe("state");
    expect(e?.stateSlug).toBe("tamil-nadu");
    expect(officialExamStatus(e!, NOW.getTime())).toBe("ADMIT_CARD_OUT");
  });

  it("reads Group I: notification 23 Jun, prelims 27 Sep (held) → result pending", () => {
    const e = byShort("TNPSC Group I 2026");
    expect(day(e?.notificationDate ?? null)).toBe("2026-06-23");
    expect(day(e?.examDate ?? null)).toBe("2026-09-27");
    expect(officialExamStatus(e!, NOW.getTime())).toBe("RESULT_PENDING");
  });

  it("reads Group IV from the 'publication of notification' release, and ignores tenders and earlier years", () => {
    const e = byShort("TNPSC Group IV 2026");
    expect(day(e?.notificationDate ?? null)).toBe("2026-10-06");
    expect(e?.examDate).toBeNull();
    expect(exams.some((x) => /tender|diploma\/iti\) \(notification no\. 11\/2024/i.test(x.title))).toBe(false);
    expect(exams.every((x) => x.notificationDate || x.examDate)).toBe(true);
  });

  it("finds the newest notification on the root page and its English PDF", () => {
    const [n] = parseTnpscRoot(fx("tnpsc-root-2026-10-24.html"));
    expect(n.notificationNo).toBe("11/2026");
    expect(n.pdfUrl).toBe("https://tnpsc.gov.in/document/english/group_english.pdf");
  });

  it("reads the Important Dates lines of the Group IV notification PDF", () => {
    const d = parseTnpscNotificationLines(lines("tnpsc-group4-notification.lines.txt"));
    expect(day(d.notificationDate)).toBe("2026-10-06");
    expect(day(d.startDate)).toBe("2026-10-06");
    expect(day(d.endDate)).toBe("2026-11-05");
    expect(day(d.examDate)).toBe("2027-01-10");
  });

  it("marks Group IV open from its published window (today is inside it)", () => {
    const base = byShort("TNPSC Group IV 2026")!;
    const d = parseTnpscNotificationLines(lines("tnpsc-group4-notification.lines.txt"));
    const e = mergeOfficialExams([{ ...base, ...d, shortName: base.shortName }])[0];
    expect(officialExamStatus(e, NOW.getTime())).toBe("APPLICATIONS_OPEN");
    // After the last date, with the exam still ahead: scheduled.
    expect(officialExamStatus(e, Date.parse("2026-11-20T12:00:00+05:30"))).toBe("EXAM_SCHEDULED");
  });
});

describe("NTA", () => {
  const notices = parseNtaNotices(fx("nta-home-2026-10-24.html"));

  it("lists the notices with the date NTA stamped on each file name", () => {
    const ugc = notices.find((n) => /UGC-NET December 2026/.test(n.title));
    expect(ugc?.url).toBe("https://nta.ac.in/Download/Notice/Notice_20261008212430.pdf");
    expect(day(ugc?.postedOn ?? null)).toBe("2026-10-08");
  });

  it("names an exam only from an application call that names a known exam", () => {
    expect(ntaExamName("Opening of the online registration portal for submission of Online Application Form for UGC-NET December 2026 examination – reg")).toBe("UGC-NET December 2026");
    expect(ntaExamName("Inviting Online Application for Joint CSIR UGC-NET December 2026")).toBe("Joint CSIR UGC-NET December 2026");
    expect(ntaExamName("Inviting Online Application Form for Study Webs of Active Learning for Young Aspiring Minds [SWAYAM-2026 (July Semester)] -reg.")).toBeNull();
    expect(ntaExamName("Declaration of results of UGC-NET June 2026 Exam conducted on 09th and 10th September 2026")).toBeNull();
  });

  it("reads the UGC-NET December 2026 schedule: apply 8-28 Oct, exam from 14 Dec", () => {
    const ugc = notices.find((n) => /UGC-NET December 2026/.test(n.title))!;
    const e = ntaExamFromNotice(ugc, lines("nta-ugc-net-dec-2026.lines.txt"))!;
    expect(e.shortName).toBe("NTA UGC-NET December 2026");
    expect(day(e.startDate)).toBe("2026-10-08");
    expect(day(e.endDate)).toBe("2026-10-28");
    expect(day(e.examDate)).toBe("2026-12-14");
    expect(e.notificationUrl).toBe(ugc.url);
    expect(officialExamStatus(e, NOW.getTime())).toBe("APPLICATIONS_OPEN");
  });

  it("returns nothing for a notice whose PDF has no readable schedule (image-only PDFs)", () => {
    const csir = notices.find((n) => /CSIR UGC-NET December 2026/.test(n.title))!;
    expect(parseNtaScheduleLines([])).toEqual({ startDate: null, endDate: null, examDate: null });
    expect(ntaExamFromNotice(csir, ["", "garbled \u0000\u0001"])).toBeNull();
  });
});

describe("DSSSB", () => {
  const ads = parseDsssbHome(fx("dsssb-home-2026-10-24.html"));

  it("lists the vacancy notices with their numbers and posting dates", () => {
    expect(ads.map((a) => a.adNo)).toEqual(["05/2026", "04/2026", "03/2026"]);
    expect(day(ads[0].postedOn)).toBe("2026-10-09");
    expect(ads[2].postedOn).toBeNull();
    expect(ads[0].detailUrl).toBe("https://dsssb.delhi.gov.in/dsssb/vacancy-notice-advertisement-no-052026-0");
  });

  it("finds the advertisement PDF on the detail page", () => {
    expect(parseDsssbAdvertisementPage(fx("dsssb-advertisement-page.html"))).toBe(
      "https://dsssb.delhi.gov.in/sites/default/files/DSSSB/circulars-orders/final_advt_05_2026_1.pdf",
    );
    expect(parseDsssbAdvertisementPage("<html></html>")).toBeNull();
  });

  it.each([
    ["03", "2026-06-16", "2026-07-15", "APPLICATIONS_CLOSED"],
    ["04", "2026-10-06", "2026-11-04", "APPLICATIONS_OPEN"],
    ["05", "2026-10-13", "2026-11-11", "APPLICATIONS_OPEN"],
  ])("reads advertisement %s/2026: opens %s, closes %s", (no, open, close, status) => {
    const win = parseDsssbAdvertisementLines(lines(`dsssb-adv-${no}-2026.lines.txt`));
    expect(day(win.startDate)).toBe(open);
    expect(day(win.endDate)).toBe(close);
    const ad = ads.find((a) => a.adNo === `${no}/2026`)!;
    const e = dsssbExamFromAdvertisement(ad, "https://dsssb.delhi.gov.in/x.pdf", win);
    expect(e.shortName).toBe(`DSSSB Advertisement ${no}/2026`);
    expect(e.stateSlug).toBe("delhi");
    expect(officialExamStatus(e, NOW.getTime())).toBe(status);
  });

  it("keeps the post names of an advertisement in its title", () => {
    const ad = ads.find((a) => a.adNo === "04/2026")!;
    const e = dsssbExamFromAdvertisement(ad, null, { startDate: null, endDate: null });
    expect(e.title).toMatch(/^DSSSB Advertisement 04\/2026: Combined Examination, 2026 for Senior Personal Assistant/);
  });
});

describe("KPSC", () => {
  const exams = parseKpscHome(fx("kpsc-home-en-2026-10-24.html"));

  it("creates one exam per notification headline and nothing from tenders or select lists", () => {
    expect(exams.map((e) => e.title)).toEqual([
      "Group-A Assistant Controller(RPC-15), Group-B Audit Officer (RPC-53), Group-B Audit Officer (13 HK + 2 Baclog) in Karnataka State Audit & Accounts Department",
      "Group-A & B 319 posts Gazetted Probationers 2026-27",
    ]);
  });

  it("takes the extended last date from the corrigendum headline (despite its spelling of 'Probationers')", () => {
    const gp = exams.find((e) => /Gazetted Probationers/.test(e.title))!;
    expect(day(gp.endDate)).toBe("2026-09-07");
    expect(gp.stateSlug).toBe("karnataka");
    expect(officialExamStatus(gp, NOW.getTime())).toBe("APPLICATIONS_CLOSED");
    const audit = exams.find((e) => /Audit/.test(e.title))!;
    expect(audit.endDate).toBeNull();
    expect(officialExamStatus(audit, NOW.getTime())).toBe("NOTIFICATION_OUT");
  });
});

describe("KEA", () => {
  const vao = KEA_RECRUITMENTS.find((r) => r.page === "vaorpc2026")!;
  const cpc = KEA_RECRUITMENTS.find((r) => r.page === "cpcrpc2026")!;

  it("reads the VAO (RPC) steps from its dated notices and ignores the compulsory Kannada test and other recruitments", () => {
    const notices = parseKeaNotices(fx("kea-vao-rpc-2026-10-24.html"));
    expect(notices.length).toBeGreaterThan(30);
    const e = keaExamFromNotices(vao, notices, null);
    expect(day(e.notificationDate)).toBe("2026-07-10");
    expect(e.notificationUrl).toBe("https://cetonline.karnataka.gov.in/keawebentry456/vaorpc2026/vao_rpc_notification_10072026kannada.pdf");
    expect(day(e.startDate)).toBe("2026-07-11");
    expect(day(e.admitCardDate)).toBe("2026-09-28");
    expect(e.examHeld).toBe(true);
    expect(day(e.resultDate)).toBe("2026-10-19");
    expect(e.examDate).toBeNull();
    expect(officialExamStatus(e, NOW.getTime())).toBe("RESULT_OUT");
  });

  it("takes the exam date only from the verified calendar entry it is given", () => {
    const notices = parseKeaNotices(fx("kea-vao-rpc-2026-10-24.html"));
    const e = keaExamFromNotices(vao, notices, { examDate: istDate(2026, 10, 4), sourceUrl: "https://example.gov.in/cal.pdf" });
    expect(day(e.examDate)).toBe("2026-10-04");
  });

  it("reads Civil Police Constable: link 9 Jun, admit card 27 Jul, provisional marks result 15 Aug", () => {
    const e = keaExamFromNotices(cpc, parseKeaNotices(fx("kea-civil-police-2026-10-24.html")), null);
    expect(day(e.startDate)).toBe("2026-06-09");
    expect(day(e.admitCardDate)).toBe("2026-07-27");
    expect(day(e.resultDate)).toBe("2026-08-15");
    expect(e.stateSlug).toBe("karnataka");
  });

  it("gives no step when the page lists none", () => {
    const e = keaExamFromNotices(vao, [], null);
    expect([e.notificationDate, e.startDate, e.admitCardDate, e.resultDate, e.examDate]).toEqual([null, null, null, null, null]);
    expect(officialExamStatus(e, NOW.getTime())).toBeNull();
  });
});

describe("mergeOfficialExams", () => {
  it("fills gaps from a second report of the same exam and never overwrites a fact", () => {
    const a = parseTnpscAnnouncements(fx("tnpsc-home-2026-10-24.html"), NOW).find((e) => e.shortName === "TNPSC Group IV 2026")!;
    const d = parseTnpscNotificationLines(lines("tnpsc-group4-notification.lines.txt"));
    const [m] = mergeOfficialExams([a, { ...a, ...d, notificationDate: istDate(2026, 1, 1) }]);
    expect(day(m.notificationDate)).toBe("2026-10-06");
    expect(day(m.examDate)).toBe("2027-01-10");
    expect(day(m.endDate)).toBe("2026-11-05");
  });
});
