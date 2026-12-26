# ForThePeople.in — Architecture

How the platform is put together today. Deliberately free of version numbers,
prices, schedules and counts: those live in `package.json`, `vercel.json`,
`src/lib/constants/razorpay-plans.ts` and the database, and drift the moment they
are copied into prose. Read `CHANGELOG.md` for what changed and when.

## 1. The shape of the system

```
 Citizens ──HTTPS──▶ Cloudflare
                       ├─ Pages and data as files (static assets)        ← what everybody reads
                       └─ Small Worker: forms, votes, donations, redirects
                                 │
 GitHub Actions, every 4 h       │     (docs/RUNBOOKS/STATIC-SITE.md)
   collect ─▶ copy public tables ─▶ next build ─▶ export ─▶ publish
                       │
                       ├─ Next.js App Router, run only to build the files
                       │     ├─ /[locale]/…            district, state, India pages
                       │     ├─ /api/data/[module]    read API behind every dashboard (exported as files)
                       │     ├─ /api/cron/*           data collection + AI, called by scripts/run-jobs.mjs
                       │     ├─ /api/admin/*          admin console (local only; signed sessions)
                       │     ├─ /api/payment/*, /api/webhooks/razorpay
                       │     └─ /api/health           liveness + freshness
                       │
                       ├─ Neon PostgreSQL  (Prisma, `src/lib/db.ts`)      ← the source of truth, and with
                       │                    STATE_STORE=postgres also snapshots, locks, sessions, limits
                       ├─ Upstash Redis    (optional, `src/lib/redis.ts`)
                       ├─ OpenRouter / Anthropic (`src/lib/ai-provider.ts`)
                       ├─ Razorpay, Resend, Sentry
                       └─ Government portals and other reputed sources (read only):
                             data.gov.in / AGMARKNET, NJDG, JJM dashboard, UDISE+, NREGA,
                             state e-procurement portals, NDMA SACHET, OpenWeather,
                             Open-Meteo, Wikipedia / Wikidata (leader checks), Google News RSS
```

Below, "Redis" means the key store in `src/lib/redis.ts`, which on the live
site is Postgres (`src/lib/pg-store.ts`). There is no long-running worker or server: the old Railway node-cron scheduler (`src/scraper/scheduler.ts`, `npm
run scraper`) and the job modules only it ran were deleted on 2026-09-28. The
old Docker files are archived in `docs/archive/docker/`.

## 2. Routing

- `src/proxy.ts` (Next.js 16's replacement for middleware) runs `next-intl`
  routing: every public path is prefixed with a locale (`/en`, `/hi`, `/kn`;
  routed locales come from `src/i18n/languages.ts`, and planned-but-unshipped
  ones redirect to `/en`); bare paths such as `/support` or `/about` redirect
  to their `/en/...` equivalent. API
  routes and `/_next` are excluded from the matcher. An optional admin IP
  allowlist is applied here as defence in depth; the real admin gate is
  per-route (section 5).
- `src/app/[locale]/layout.tsx` wraps every page in the React Query provider,
  the progress bar, banners, header, the Report link and the footer.
- **Site chrome** (`src/components/home/`, design v6): two bars, never more.
  - `HeaderBar` (56 px, sticky): logo, one place button, search,
    `LanguageMenu` and `HeaderMenu`. The place button and search open the
    same dialog, `layout/PlaceSwitcher.tsx`: states, districts, taluks
    (`layout/place-search.ts`) and the district's topics.
  - `common/SectionTabs` (48 px, sticky under the header): the six topic
    groups on district pages (`district/shell/DistrictBar.tsx`) and the
    sections of the India page.
  - `Footer` is the same on every page. The GitHub star count is fetched on
    the server at most once an hour (`github-stars.ts`).
  - `DisclaimerLine` ("Independent. Not a government website.") is under the
    title of the home, district and India pages and in the footer.
  - The site tour (`src/components/tour/`) starts only from its footer link.
- **Date line** (`StatusStrip.tsx`; the rules are pure and tested in
  `status-strip.ts`), on the home page above the prices only:
  - **Clock:** the browser's time in IST, redrawn each minute. Nothing is
    drawn on the server, so there is no hydration mismatch.
  - **Share market:** NSE hours (Mon–Fri 09:15–15:30 IST) plus the newest
    Sensex / Nifty quote from `/api/data/prices`. It says "open" only when a
    quote is recent, "closed" outside hours or when a snapshot well into the
    session still has an older day's quote (a holiday), and nothing
    otherwise. There is no holiday calendar.
- **Report link** (`src/components/common/ReportButton.tsx`), mounted once
  in `[locale]/layout.tsx`:
  - Opens a short form that already knows the page: title, address and, on
    district pages, the state, district and dashboard. It posts to the
    existing `/api/feedback`; a 429 gets its own message.
  - Hidden on admin pages. India pages use it too.
  - It is the only report form. `reportContext()` sends the state, district and module (or taluk) with
    every report made there.
- `src/app/[locale]/[state]/[district]/<module>/page.tsx` — one folder per
  module. The tabs and the "All topics" list are built from the module registry
  (`src/lib/topics.ts`), so adding a folder plus a registry entry adds a
  module.
- District pages share one shell from the district layout:
  - `DistrictBar`: the six topic groups in the sticky tab bar, a quiet row
    with the open group's topics, and "All topics" (a dialog with every topic
    by group and one "Not collected yet" list). Whether a topic has something
    to show is one shared rule, `topicHasContent` in `src/lib/freshness.ts`.
  - Overview: one sentence and four figures, then plain lists: news, weather
    and prices, five people to contact, topics, taluks (`district/overview/`;
    what each list picks is in `src/lib/overview.ts`). The state, taluk and
    not-open-yet pages use the same lists. Topic pages say the age of their
    data once, under the title.
  - `StaleNotice` / `StaleDataNotice`: "this data is N days old", from each
    module's expected max age in the registry.
  - `VerifyPanel`: "How we know this" at the end, closed until opened:
    source, checks and limits, one line per dataset. It also shows each
    dataset's double-check status from `/api/data/verification`
    (`shell/useVerification.ts`, parsing in `shell/verification.ts`). If that
    route fails or answers something unknown, the panel stays as before.
- Module pages with their own read routes: the weather page reads
  `/api/data/forecast` (`useForecast()`), the courts page reads
  `/api/data/court-pendency`.
- `src/app/[locale]/prices` — gold, silver, markets and the rupee, with
  1-week, 1-month and 3-month trends (`/api/data/prices`, `src/lib/markets/`).
  Values are fetched live and cached; nothing is invented when a source
  refuses.
- `src/app/[locale]/india/...` — the national roll-up, driven by
  `src/lib/india/india-modules.ts` and statically generated with revalidation.
  What a page shows is decided in `src/lib/india/topics.ts` (no empty value,
  one figure per topic, no fact twice, states compared on one measure only);
  `src/components/india/` holds one stylesheet and the shared parts
  (`KeyFigures`, `IndiaSection`, `RowList`, `BarTable`, `Fold`). Topics
  without figures are named once at the end and get no link.
- `src/app/[locale]/admin/...` — the admin console (tabs are client components
  under the same folder). `/admin/review` and `/admin/security` are standalone
  tool pages. The admin is not on the public site; run the app locally.
- Everything public lives under `src/app/[locale]/…` (about, contribute,
  feedback, support, privacy and disclaimer moved there in e505d27). Directly
  under `src/app/` there are only the root layout and page, the error and
  not-found pages, global CSS, the favicon and the SEO/metadata routes below.
- SEO: `src/app/robots.ts`, `src/app/sitemap.ts` (built from the active
  district list), `share-image.png/route.tsx` (the one picture for every shared link, used by `src/lib/share-preview.ts`), `manifest.ts`. `public/.well-known/`
  holds `security.txt` and `funding-manifest-urls`; `public/funding.json` is the
  FLOSS/fund manifest.

## 3. Data flow

1. **Collection** — `src/scraper/jobs/*.ts` are plain async functions, one per
   data type (crops, dams, weather, news, budget, exams, RTI, courts, ...). Each
   fetches a government portal or other reputed source with a per-call
   timeout, parses it (Cheerio / JSON), and upserts rows through Prisma. On
   failure a job writes **nothing** and returns a failed status; it never
   estimates.
   - The v5.1 portal collectors are `courts-njdg.ts`, `jjm-dashboard.ts`,
     `udise-schools.ts`, `mgnrega-glance.ts`, `gepnic-tenders.ts` and
     `institution-tenders.ts`. Their
     parsers and checks are in `src/scraper/lib/` (`jjm.ts`, `udise.ts`,
     `nrega.ts`, `gepnic.ts`, `gepnic-central.ts`, `institution-tenders.ts`)
     and `src/lib/courts/`. The tender collectors write through a sink
     (`tender-sink.ts`: dry run; `jobs/tender-sink-db.ts`: Tender rows, one
     `TenderScraperRun` row per portal, a Redis "not ours" list); the portals,
     central-body rules and PIN ranges are data in
     `src/lib/constants/tender-portals.ts`. Each one cross-checks the
     source against itself (totals add up, two endpoints agree) before it
     writes anything.
   - `src/scraper/lib/collector-registry.ts` (`PORTAL_COLLECTORS`) lists them
     with module, cron, schedule, storage, source and expected age, for the
     "Where our data comes from" page and the freshness checks. Nothing reads
     it yet.
   - The old jobs that called dead APIs (courts, JJM, MGNREGA, schools,
     power, police, housing, RTI and others) ran only from the retired local
     scheduler and were deleted with it; `git log -- src/scraper/scheduler.ts`
     finds them.
2. **Scheduling** — `vercel.json` `crons` calls `src/app/api/cron/<job>/route.ts`
   on a schedule. Each route checks `Authorization: Bearer <CRON_SECRET>`, runs
   the job(s) inside its own time budget, and records a `ScraperLog` row per
   run (success or failure, rows written, duration), which the verification
   panel and admin read. The slow collectors also take a Redis lock
   (`lock:cron:<name>`) so overlapping runs cannot
   double-write; some routes post an admin alert on failure. Beyond the
   original jobs:
   - `scrape-alerts` reads NDMA SACHET, the official disaster-alert feed.
   - `scrape-weather` falls back to Open-Meteo when OpenWeather fails.
   - `health-score` recomputes a score per district from measured items only.
     No page shows it until most items are measured.
   - `verify-data` runs the double-check (item 7 below).
   - `dedupe-data` runs the duplicate guard (item 9 below).
   - `scrape-courts` reads NJDG; `scrape-jjm`, `scrape-schools`,
     `scrape-mgnrega` and `scrape-tenders` read the JJM dashboard, UDISE+,
     the NREGA "At a glance" page and the state e-procurement portals.
   - `scrape-fuel` reads PPAC's daily metro petrol/diesel table and checks
     Delhi against PPAC's "as on" line and BPCL's price build-up (PDFs read
     by the small `src/scraper/lib/pdf-text.ts`); Redis `ftp:data:fuel`.
   `/api/health` reads those timestamps and reports `degraded` when a job is
   older than twice its schedule.
3. **Storage** — Neon PostgreSQL via Prisma (`prisma/schema.prisma`, generated
   client under `src/generated/prisma`, git-ignored). Money is stored in whole
   rupees. Districts are registered in `src/lib/constants/districts.ts`
   (`isActive` flag + `getTotalActiveDistrictCount()`); everything else about a
   district comes from the DB.
   - Some district figures have no table yet and live in Redis:
     - UDISE+ and MGNREGA snapshots: `ftp:data:udise:<slug>` and
       `ftp:data:mgnrega:<slug>` (`src/scraper/lib/district-snapshot.ts`). No
       expiry; written only after every check passed, so a failed run keeps
       the last good one. Read with `readDistrictSnapshot()` by the data API
       (schools, gram-panchayat) and the freshness and dataset-dates routes.
     - The NJDG courts snapshot: `ftp:courts:njdg:<slug>`, and High Courts at
       `ftp:courts:njdg-hc:<stateCode>` (`src/lib/courts/store.ts`, 120-day
       expiry). The collector also writes this year's filed / decided /
       waiting figures to `CourtStat` (source prefix `NJDG district
       dashboard`), so the page still has figures if the key is lost.
   - A proposed `DistrictIndicator` table would replace the UDISE+ / MGNREGA
     keys; it is not in the schema.
4. **Serving** — `src/app/api/data/[module]/route.ts` is the single read API.
   It normalises `?district=` / `?state=`, reads through the Redis cache
   (`src/lib/cache.ts`, short TTL) and returns `{ data, updatedAt, source }`.
   - **What each page needs** is one list, `src/lib/page-queries.ts`.
     `TopicPageData` in a topic's `layout.tsx` runs those routes on the server
     (`src/lib/page-data.ts`) and puts the answers in the page. Components ask
     for the same address with `useQuery(apiQuery(url))` (`src/lib/api-client.ts`;
     the address is the key) and find the answer there, so the published file
     holds the real content without JavaScript, and one address is read once.
   - A file is opened hours after it was drawn: `useClientNow()` is the moment
     of drawing until the page has opened, then the reader's clock.
     `useUrlQuery()` reads `?…` after opening; `useSearchParams()` would leave
     the page out of the file.
   Smaller read-only routes sit beside it for single features:
   - `election-events` (election calendar)
   - `leader-news` (headlines naming a leader, for the leader detail sheet)
   - `responsibility-news` (this fortnight's news topics, which drive "What
     you can do")
   - `exam-news`
   - `scheme-coverage`
   - `dam-history`
   - `glance` (the at-a-glance row)
   - `dataset-dates` (newest date per dataset, for the stale notice and the
     verification panel)
   - `freshness` (how old each dataset is, for the stale notice, the
     topic list and "How we know this")
   - `verification` (the double-check status per dataset, item 7)
   - `forecast` (today, tomorrow and the next days, item 8)
   - `court-pendency` (the NJDG snapshot; it never returns the hand-seeded
     `CourtStat` rows)
   - `prices`

   None of them writes to the database; some cache their answer in Redis.
   Slugs are checked (`src/lib/read-api.ts`) before any cache or database
   work, and `[module]` answers 404 for a module it does not serve.
   `/api/public/district/<slug>` is the one route meant for other sites
   (CORS open); each item it sends names its own source.
5. **Freshness** — every payload carries its `updatedAt`. The district shell
   reads `/api/data/freshness` (the district bar's feed pill,
   `StaleDataNotice`, `VerifyPanel`) and the kit's `AsOfText` / `ReadingAge`
   turn dates into translated "N days old" text. Nothing is labelled live by
   default.
6. **Content edits** — the admin Content Editor writes to the same tables and
   invalidates the cache key; every change is recorded in `UpdateLog` with the
   old/new diff (`src/lib/update-log.ts`) and surfaced on the district
   `update-log` page.
7. **Double-check (verification)** — `src/lib/verification/` has one verifier
   per dataset: freshness, leaders, weather, dams and mandi. The daily
   `verify-data` cron runs them, each with its own time cap.
   - Each compares our stored value with a second source: another weather
     service; CEDA's mirror of AGMARKNET; a re-read of the Karnataka water
     portal; Wikipedia and Wikidata for the Chief Minister, Deputy CM,
     Governor or Lieutenant Governor, Prime Minister and President.
   - It writes `DataVerification` rows. Disagreements become review items in
     `NewsActionQueue` (dataType `verify-leaders`). It never changes the data
     it checks.
   - `/api/data/verification` serves the summary (`verified`,
     `single-source`, `disagreement`, `unchecked`). Until `npm run db:push`
     creates the table, every dataset is "unchecked".
   - How it works and how to add a verifier: `docs/VERIFICATION.md`.
8. **Weather forecast** — `src/lib/weather/`:
   - `codes.ts`: one set of weather kinds for Open-Meteo codes, OpenWeather
     codes and stored description text.
   - `forecast.ts`: parses both sources into IST days with range checks (a
     bad value becomes "—"), and compares them (agree within 3°).
   - `fetch-forecast.ts` and `use-forecast.ts` (the React Query hook).
   - `/api/data/forecast` asks Open-Meteo (no key) and, when
     `OPENWEATHER_API_KEY` is set, OpenWeather at the same time. The point is
     the district HQ from `src/lib/geo/district-centroids.ts`; a district
     without one gets 404, so no source is asked with a guessed location.
     Redis cache 1 h (5 min after a failure), CDN 30 min.
   - "Right now" on the weather page: our stored reading if it is 3 hours old
     or less; else the forecast's current value, labelled with its source and
     time; else the old reading in grey with its age.
   - `src/components/weather/` draws it (`ForecastCards`, `ForecastStrip`,
     `ForecastDaySheet`, `WeatherArt`); the district overview shows today's
     weather with `DailyFacts` in `district/overview/OverviewParts.tsx`.

9. **Duplicates** — `src/lib/dedupe/`:
   - `keys.ts`: when two rows are the same thing (canonical names, exam
     keys, exam status and election-type sets, URL / PIN / constituency
     keys, a similarity score). `match.ts`: `findSameNamed()`, the lookup
     every named-row writer does before it creates.
   - `exam-rules.ts`: government organisers only; one row per exam per
     place (national: no state or district; state: no district).
   - Exam sources (`src/scraper/jobs/exams.ts`): `src/scraper/lib/exam-sources.ts`
     (UPSC, SSC, status rule), `exam-feeds.ts` (TNPSC, NTA, DSSSB, KPSC, KEA
     parsers), `exam-write.ts` (what an official record does to a stored row),
     `robots.ts`, `tls-intermediates.ts` + `https-with-ca.ts`; hand-read dates in
     `src/lib/exams/verified-exam-dates.ts`. See `docs/RUNBOOKS/exams-sources.md`.
   - `guard.ts` + cron `dedupe-data`: exact duplicates merged
     automatically, conflicts and similar names queued once in
     `NewsActionQueue` (dataType `verify-duplicates`).
   - `scripts/archive/dedupe-2026-09.ts`: the one-time clean-up with the same
     guard (applied 28 Sep 2026).

## 4. AI

`src/lib/ai-provider.ts` is the only place that talks to a model.
`src/lib/ai-models.ts` (pure, unit-tested) decides which models a call may try
and in what order. `callAI()` / `callAIJSON()` take a `purpose` and pick a
chain:

- `news-analysis` (and `classify`, `summarize`, `format`) → **Tier 1**: a free
  router on OpenRouter first, then free models, then a paid backstop that
  always keeps the last slot and is used only when `AI_PAID_FALLBACK=1`. A
  keyword classifier in `src/scraper/jobs/news.ts` runs first so most
  articles never reach a model.
- `insight` / `document` → **Tier 2**: two low-cost paid models, then the free
  Tier-1 chain. Insights run twice daily, only after `hasDataChanged()` says
  the district's data moved. Output is stored per district/module and
  rendered by `AIInsightCard`.
- `fact-check` → a Claude Sonnet model, then a smaller Claude model; never a
  free model. Manual trigger from the admin console only.
- At most 4 models are tried per call (2 for fact-check). Models missing from
  OpenRouter's live list or with an open circuit breaker are skipped. Every
  call is logged (`AIUsageLog`) with provider, model, tokens and cost so the
  admin Costs tab is real spend, not an estimate.

Model ids live only in `src/lib/ai-models.ts` (and the `AIProviderSettings`
row the admin can edit); do not copy them into this file. The current chain
and why it was chosen: `docs/RUNBOOKS/ai-models.md`.

**Translation of live text** (news, AI insights) is separate from `callAI`.
`src/lib/translation/` translates each new item **once** into every
switched-on language through a translation provider (Bhashini, Google or
Sarvam, chosen by env key), and stores the result in `ContentTranslation`.
The data APIs take `?locale=` and swap in the stored text with one DB read.
A page request never calls a provider, so switching language costs nothing.
Writers: `scrape-news`, `generate-insights`, and the catch-up cron
`translate-content`. Details: `docs/I18N.md` §3.

## 5. Authentication and security

- **Admin sessions** (`src/lib/admin-auth.ts`): login = password + TOTP. A
  session is a random id in the store, Redis or Postgres (`admin:session:<id>`, short TTL,
  delete to revoke) plus an HMAC-signed cookie `<id>.<expiry>.<hmac>` signed
  with `ADMIN_SESSION_SECRET`. `requireAdmin()` verifies HMAC, expiry and that
  the session still exists, and is called by every admin route, page and server
  action. There is no other way in: a password in a header is not accepted. A
  failed read of the 2FA state ends the login. Rules:
  `src/lib/admin-second-factor.ts`; runbook: `docs/RUNBOOKS/admin-auth.md`.
- **TOTP** (`src/lib/totp.ts`): secret encrypted at rest with
  `ENCRYPTION_SECRET` (AES-256-GCM, `src/lib/encryption.ts`); a code works once; the 2FA step is bound to a signed challenge cookie so it
  cannot be reached without the password step, and is rate-limited. Every code
  check (login, vault unlock, 2FA verify / disable) is throttled per IP and
  fails closed. Lost phone and codes: `scripts/turn-off-admin-2fa.ts`.
- **API Key Vault** (`src/lib/vault-session.ts`): a separate, shorter TOTP-bound
  session for revealing stored third-party keys, bound to the admin cookie
  (`requireVaultSession()`); the unlock code is throttled and counts towards
  the login lockout; reveals are capped and audit-logged (`src/lib/audit-log.ts`).
- **Rate limiting** (`src/lib/rate-limit.ts`): counters keyed by an HMAC of the
  address (`VOTE_IP_SALT`, `hashIp(getClientIp(req))`; IPv6 by its /64). The live
  Worker answers 503 when the limiter, the store or the key is missing. Citizens' raw
  IPs are never stored (feedback keeps the same salted hash); only the admin's
  own login IP is kept, in `AdminAuth` and the admin audit log.
- **Crons**: bearer `CRON_SECRET`, plus Redis locks on the slow collectors.
  Collectors identify themselves honestly in their user agent, wait between
  requests and never use captcha-protected pages.
- **Payments** (rules pure and tested in `src/lib/supporter-payment.ts`):
  - One-time: `create-order` stores the order under a one-time tier within its
    bounds → checkout → `/api/payment/verify` checks the HMAC signature and
    that the contribution belongs to that order. The supporter row is written
    by `recordOneTimePayment()` (`src/lib/record-supporter-payment.ts`), the
    one writer shared with the webhook (`payment.captured`, when the browser
    never came back) and the admin Sync button: checkout name (never the
    payer's contact), checkout visibility, an expiry by amount, and never a
    row for a monthly debit (`invoice_id`).
  - Monthly: `create-subscription` checks tier, amount and place and writes
    them into the subscription's notes; `verify-subscription` reads them back
    from Razorpay (never from the browser). The webhook keeps status, badge
    and expiry current; a cancelled or halted subscription expires at the end
    of the paid period.
  - `/api/webhooks/razorpay` verifies `RAZORPAY_WEBHOOK_SECRET` in constant
    time. Every writer clears the supporter lists with `bustSupporterCaches()`
    (`src/lib/supporter-cache.ts`).
- **Headers**: `vercel.json` sets nosniff / frame-deny / referrer / permissions
  policies site-wide. Admin JSON is `Cache-Control: no-store`; public data
  routes may be CDN-cached briefly.
- **Privacy**: Plausible (cookieless), DPDP policy at `/privacy`, supporter
  records anonymised at the API boundary: `publicDisplayName()` in
  `src/lib/supporter-name.ts` sends "Anonymous" for supporters who did not opt
  in and masks names that are really a phone number or e-mail address as
  "Supporter" (older webhook rows can hold the payer's contact as the name; new
  rows never take it). `/api/data/contributors` and `/api/payment/contributors`
  both use it; the support components run `src/components/support/public-name.ts`
  as a second guard on screen. Name/message validators are in
  `src/lib/validators/`.
- **Secrets**: only names in git (`.env.example`); values in Vercel env and the
  owner's password manager. Push protection is on.

## 6. Where state lives

| State | Where | Notes |
|---|---|---|
| All civic data, supporters, logs, settings | Neon PostgreSQL | Prisma; schema changes are manual `db:push` before code push |
| Cache of API responses | Upstash Redis | short TTL, invalidated by admin edits; the forecast is cached per district (`ftp:forecast:v1:<state>/<district>`) |
| Admin + vault sessions, rate limits, cron locks | Upstash Redis | keys prefixed `admin:`, `rate:`, `lock:` (cron locks: `lock:cron:<name>`) |
| Cron run state | Postgres | one `ScraperLog` row per run (`docs/RUNBOOKS/crons.md`) |
| District figures with no table yet | Upstash Redis | `ftp:data:udise:<slug>`, `ftp:data:mgnrega:<slug>` (no expiry), `ftp:courts:njdg:<slug>`, `ftp:courts:njdg-hc:<stateCode>` (120 days) |
| Double-check results | Neon PostgreSQL | `DataVerification` rows (needs `db:push`); review items in `NewsActionQueue` |
| Which districts exist / are active | `src/lib/constants/districts.ts` | code, so it ships with a deploy |
| Module registry, India modules, responsibility copy | `src/lib/constants/*`, `src/lib/india/*` | code |
| Translations | `src/dictionaries/<locale>.json` + `<locale>/page_*.json` via `next-intl` (namespaces indexed by `scripts/gen-i18n-namespaces.mjs`) | `en` live and default; `hi`, `kn` beta (machine drafts). Live text (news, insights) via `ContentTranslation` + the `translate-content` cron — needs `db:push` + one provider key |
| Map boundaries | `public/geo/*.json` | with source attribution |
| Support-page copy, announcements | DB rows edited from admin | fall back to `src/lib/support-defaults.ts` |
| Env configuration | Vercel project env | names listed in `.env.example` |
| Error telemetry | Sentry | release tagged with the git SHA |
| Traffic analytics | Plausible | pulled into the admin Traffic tab via its stats API |

## 7. Build, deploy, run

- **Local**: `nvm use` (Node from `.nvmrc`), `npm install`, `.env.local`,
  `npx prisma generate`, `npm run dev`.
- **Checks**: `npm run lint`, `npx tsc --noEmit`, `npm test` (Vitest over pure
  helpers in `tests/`, no DB). CI runs all three plus `next build` against a
  throwaway Postgres.
- **Deploy**: GitHub → Actions → "Refresh data and publish", by schedule or by
  hand; it always publishes what is on `main`. Details and the way to publish from
  a computer: `docs/RUNBOOKS/STATIC-SITE.md`. The build **never** touches the schema.
- **Schema change**: edit `prisma/schema.prisma` → `npm run db:push` against
  prod → then push the code. (Seeds are also run by hand: `npx tsx prisma/seed-*.ts`.)
- **Rollback**: Cloudflare → Workers → `forthepeople-site` → Deployments → roll back
  to the previous version; publishing never
  mutates data, so rollback is safe.

## 8. Repository map

```
.github/          CI (lint, type-check+build, unit tests), Dependabot, PR template, CODEOWNERS
docs/             BLUEPRINT-UNIFIED (overview), this file, DESIGN-SYSTEM, LAYOUT, MODULE-MAP,
                  I18N, RUNBOOKS/, module guides; archive/ holds history only
prisma/           schema + seed scripts (one per district / module)
public/           static assets, geo boundaries, funding.json, .well-known/
scripts/          reusable ops scripts (i18n index, geo rewind, health scores, activation);
                  archive/ = provenance only; not type-checked by the app tsconfig
src/app/          routes (see section 2)
src/components/   UI by area: district/ (the kit: ui.tsx, visuals.tsx, DetailSheet;
                  shell/ = topic tabs, glance row, overview cards, "How we know this"),
                  layout/, home/ (home page + site chrome: header, date line,
                  footer), india/, map/, admin/, support/, site/, common/
                  (ReportButton, LanguageMenu), graphics/ (shared SVG category
                  glyphs), weather/ (forecast cards and drawings), and per-module
                  folders (accountability, community, money, farm, crops, water,
                  land-water, demographics, services-1, services-2, tenders, …)
src/hooks/        React Query hooks for client components
src/lib/          everything shared: db, redis, cache, ai-provider, ai-models, admin-auth,
                  tenders, validators; verification/ (double-check), weather/
                  (forecast), courts/ (NJDG snapshot), dedupe/ (canonical keys,
                  duplicate guard)
src/scraper/      collection job modules + parsers (lib/), run by the cron routes:
                  news, crops, weather, dams, alerts, exams, budget, AI analysis,
                  courts, JJM, schools, MGNREGA, tenders and fuel
tests/            Vitest suites
```

## 9. Things that are intentionally NOT in the system

- No ORM other than Prisma, no ioredis, no middleware.ts, no long-lived worker.
- No estimated or interpolated numbers anywhere: a missing source is an empty state.
- No advertising, no third-party cookies, no user accounts for citizens.
- No foreign-currency funding channels (domestic contributions only).
