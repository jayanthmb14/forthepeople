# Exams & jobs: where each source stands

The `update-exams` cron (`src/scraper/jobs/exams.ts`) reads the bodies' own
pages. Rule: every date shown comes from the official notice with its URL;
unknown stays blank. Read on 24 Oct 2026; re-check a "no" before giving up.

## Collected (each is independent; a failure or a block never fails the run)

| Source | Reads | Parser | Dates it can give |
|---|---|---|---|
| upsc.gov.in | active-exams list + each exam page | `exam-sources.ts` | notification, last date, exam, admit card, result |
| ssc.gov.in | `api/admin/5.1/liveExams` (the JSON the site loads) | `exam-sources.ts` | application window, exam, admit card, fee, age |
| tnpsc.gov.in | home announcements + newest notification PDF | `exam-feeds.ts` | notification, application window, exam, hall ticket out |
| nta.ac.in | "Latest @ NTA" notices that open applications + the notice PDF | `exam-feeds.ts` | application window, exam. Image-only PDFs (CSIR-NET) give nothing |
| dsssb.delhi.gov.in | vacancy notices + each advertisement PDF | `exam-feeds.ts` | application window (exam dates come per post code, later) |
| kpsc.karnataka.gov.in/en | notification headlines | `exam-feeds.ts` | last date (when a corrigendum headline says so) |
| cetonline.karnataka.gov.in/kea | one dated notice list per recruitment | `exam-feeds.ts` | notification, application link, admit card, exam held, provisional result |

## Not collected, and why

| Source | Why | What to do |
|---|---|---|
| **upsc.gov.in** | Akamai answers every non-browser request, robots.txt included, with HTTP 403 "Access Denied". The job tries once a day and reports `blocked`. **Never** work around it (no browser user agent, no proxy, no archive copy: the newest Wayback copy is March 2025). | Read the exam calendar PDF by hand and add the date to `src/lib/exams/verified-exam-dates.ts` (official URL, read-on day, 45-day life). Ask UPSC for an API or feed if the site grows. |
| ibps.in | TLS handshake fails from our network | Same manual route |
| RRB (rrb.indianrailways.gov.in) | CEN list is rendered by script; rrbcdg.gov.in does not answer | Same manual route (rrbapply.gov.in has the dates after each CEN) |
| mpsc.gov.in | script-rendered; its data API `/web/api/` is Disallowed by robots.txt | Do not use the API |
| WBPSC, WBSSC, WB police/TET, TGPSC, TANGEDCO | no connection from our network | Re-test from Vercel before assuming |
| RBI opportunities | CAPTCHA | Never bypassed |
| UPPSC | notices are PDFs whose dates are not in the page text | A PDF parser per notice type would be needed |
| KEA exam calendar PDF | its font cannot be decoded by the in-house PDF reader | Dates are in the verified table (`kea:*` keys) |

## Things that bit us

- **KPSC's server sends the wrong intermediate certificate.** Node says
  `UNABLE_TO_VERIFY_LEAF_SIGNATURE`; browsers and curl fetch the right one
  themselves. `src/scraper/lib/tls-intermediates.ts` supplies it for that one
  host; verification stays on. It expires 2029-06-23 (a test fails after).
- **Seed rows.** `GovernmentExam` rows with no official source URL came from the
  April 2026 seed (invented post counts and dates). An official record for the
  same exam replaces their dates and post count (`planExamWrite`); the page
  shows no dates for an exam it cannot trace to an official link.
- **Exam keys.** A new source must give a `shortName`/title whose canonical key
  (`src/lib/dedupe/keys.ts`) equals the stored row's, or the job creates a
  duplicate. TNPSC titles carry the year and drop the repeated numeral for this.

## Dry run

`npx tsx scripts/dry-run-exams.ts` reads every source live and the stored exams
(SELECT only, through a view with no write methods) and prints what a real run
would write.
