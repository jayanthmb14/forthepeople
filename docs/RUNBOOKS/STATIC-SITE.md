# How forthepeople.in is hosted

Since 24 December 2026 the public site is a set of files on Cloudflare. No
server answers visitors, so there is nothing to run out of memory or bandwidth.

| Part | What it does | Where | Free limit |
|---|---|---|---|
| Pages and data files | Everything a visitor reads | Cloudflare Workers static assets, `forthepeople-site` | No traffic limit; 20,000 files a version |
| Small Worker | Redirects, missing pages, forms, donations | Same Worker, `scripts/static-site/worker-entry.ts` | 100,000 requests a day |
| Data updates | Collect, build, publish, every 4 hours | GitHub Actions, `.github/workflows/refresh.yml` | Free for a public repository |
| Database | All collected data, and what the jobs remember | Neon (Singapore) | 5 GB read and 100 compute hours a month |
| India relay | Government sites that only answer Indian addresses | Cloudflare Worker in Mumbai, `scripts/india-fetch/` | 100,000 requests a day |

The admin panel is not on the public site. Run the app locally to use it.

## What one update does

1. `scripts/run-jobs.mjs due` runs every job in `vercel.json` whose turn has come,
   without a web server. The result of each job is one row in `ScraperLog`.
2. `scripts/static-site/copy-db.mjs` copies the public tables to a local database.
   Private tables and supporters' contact details are never copied.
3. `npm run build`, then `scripts/static-site/export.mjs`, writes `static-site/`.
   It stops with an error, and nothing is published, if any page is missing.
4. `wrangler deploy` publishes it. Visitors see the old version until the new one is complete.

A failed job does not stop the update. The run turns red and GitHub e-mails the owner.

## Set up once (owner)

1. GitHub → Settings → Environments → `Production` (it exists already); under
   "Deployment branches and tags", choose "Selected branches" and allow only `main`.
2. Cloudflare → My Profile → API Tokens → "Edit Cloudflare Workers" template, limited to
   this account and the forthepeople.in zone. Then:
   `gh secret set CLOUDFLARE_API_TOKEN --env production` and paste it when asked, and
   `gh secret set CLOUDFLARE_ACCOUNT_ID --env production`.
3. `node scripts/static-site/set-secrets.mjs github`
4. `node scripts/static-site/set-secrets.mjs cloudflare` (turns on donations and forms)
5. Optional: Razorpay → Webhooks → `https://forthepeople.in/api/webhooks/razorpay` with a new
   secret, then `cd scripts/static-site && npx wrangler secret put RAZORPAY_WEBHOOK_SECRET`.
   Without it, `reconcile-payments` still finds every donation at the next update.

## Everyday tasks

- **Update now:** GitHub → Actions → "Refresh data and publish" → Run workflow. `none` republishes
  without collecting; a job name runs just that job.
- **Go back one version:** `cd scripts/static-site && npx wrangler rollback`.
- **When was it last built?** https://forthepeople.in/_data/build.json
- **Why did a job fail?** Open the run's "Collect data" step, or read `ScraperLog`.
- **Publish by hand** (the local database must exist and be empty):

  ```bash
  npx prisma db push && node scripts/static-site/copy-db.mjs
  npm run build && node scripts/static-site/export.mjs
  cd scripts/static-site && npx wrangler deploy
  ```

## Things to know

- GitHub turns scheduled workflows off after 60 days without a commit. It e-mails first; one click
  in the Actions tab turns them on again.
- A database schema change must be pushed to the live database before the code: `copy-db.mjs`
  stops when a column is missing.
- Jobs keep what they remember in `AdminSetting` rows that start with `kv:` (`src/lib/pg-store.ts`,
  `STATE_STORE=postgres`). Redis is no longer needed.
- A page reads `/_data/*.json` where the app would call `/api/data/*`
  (`scripts/static-site/data-files.mjs`). A new read-only API call needs a line in `export.mjs`,
  or its page shows an error on the live site.
- Statuses such as "up to date" are worked out in the browser from the data's date, because a file
  can be older than its reader (`rejudged()` in `src/lib/freshness.ts`).
