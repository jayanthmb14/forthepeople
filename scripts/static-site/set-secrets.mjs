/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Run by the owner, once, and again when a key changes:
 *
 *   node scripts/static-site/set-secrets.mjs cloudflare   donations and forms on the live site
 *   node scripts/static-site/set-secrets.mjs github       the data updates (needs the "production" environment)
 *
 * Reads the values from ~/ftp-render.env (or SECRETS_FILE) and hands them to
 * wrangler or gh over a pipe. Prints names only, never a value.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { parse } from "dotenv";

const file = process.env.SECRETS_FILE ?? path.join(homedir(), "ftp-render.env");
const values = parse(readFileSync(file));
values.INDIA_FETCH_SECRET ??= values.CRON_SECRET; // the relay still knows it by its old name
const REPO = "jayanthmb14/forthepeople";

const SETS = {
  cloudflare: ["DATABASE_URL", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RESEND_API_KEY", "ADMIN_EMAIL", "VOTE_IP_SALT"],
  github: [
    "DATABASE_URL", "DATA_GOV_API_KEY", "OPENWEATHER_API_KEY", "OPENROUTER_API_KEY", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET",
    "RESEND_API_KEY", "ADMIN_EMAIL", "INDIA_FETCH_SECRET", "NEXT_PUBLIC_SENTRY_DSN",
  ],
};

const where = process.argv[2];
const names = SETS[where];
if (!names) {
  console.error("say where: cloudflare or github");
  process.exit(2);
}
const missing = names.filter((n) => !values[n]);
if (missing.length) {
  console.error(`not in ${file}: ${missing.join(", ")}`);
  process.exit(1);
}

function run(command, args, input, cwd) {
  const res = spawnSync(command, args, { input, cwd, stdio: ["pipe", "inherit", "inherit"] });
  if (res.status !== 0) {
    console.error(`${command} failed; nothing more was set`);
    process.exit(1);
  }
}

if (where === "cloudflare") {
  const input = JSON.stringify(Object.fromEntries(names.map((n) => [n, values[n]])));
  run("npx", ["-y", "wrangler@4", "secret", "bulk"], input, import.meta.dirname);
} else {
  // gh reads the value from the pipe when --body is not given.
  for (const n of names) run("gh", ["secret", "set", n, "--repo", REPO, "--env", "production"], values[n]);
}
console.log(`set on ${where}: ${names.join(", ")}`);
