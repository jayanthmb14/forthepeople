# Runbook — Admin login, second step, limits and lockout

_Last updated: 2026-12-25. Code: `src/lib/admin-auth.ts`, `src/lib/admin-second-factor.ts`, `src/lib/totp.ts`, `src/lib/rate-limit.ts`, `src/app/[locale]/admin/actions.ts`._

How the one admin account logs in, what protects it, and what to do when
something goes wrong. No secret values here, only variable NAMES.

**The admin panel is not on the public site** (since 24 December 2026). Run the
app on your own computer and open http://localhost:3000/en/admin. If it is ever
put online again, put Cloudflare Access in front of `/*/admin*` and
`/api/admin/*` first.

"The store" below is the counter and session store: Redis when `REDIS_URL` is
set, or `AdminSetting` rows starting with `kv:` when `STATE_STORE=postgres`.

---

## 1. The login flow (what happens when you press "Login")

```
 browser                     server                              the store
 ───────                     ──────                              ─────────
 password ─────────────────► loginAction
                             ├─ is login locked?  ───────────── admin:login-lock ?
                             ├─ per-IP limiter (5 / 15 min) ─── rate:admin-login:<ipHash>
                             ├─ safeEqual(password, ADMIN_PASSWORD)   ← constant time
                             └─ read the 2FA state   ← cannot be read: stop, error=config
                                 on, secret missing ► stop, error=config
                                 on  ► mint PENDING token ───── admin:totp-pending:<nonce>
                                       (5 min, bound to ipHash)          = { ipHash }
 ◄── cookies: admin_totp_token = <nonce>.<expiryMs>.<hmac>
              admin_totp_pending = "ok"   (UI hint only, no authority)

 6-digit code ─────────────► totpAction
                             ├─ verify token: signature + expiry (pure)
                             ├─ nonce still stored?   same ipHash? ─ admin:totp-pending:<nonce>
                             ├─ is login locked?
                             ├─ per-IP limiter (5 / 15 min) ─── rate:admin-totp:<ipHash>
                             ├─ global limiter (30 / 15 min) ── rate:admin-totp:global
                             ├─ code right and not used before? ─── admin:totp-used:<step> (5 min)
                             │  or backup code, crossed off before it counts
                             └─ success ► consume nonce (DEL), mint SESSION
                                                                  admin:session:<id> (8 h)
 ◄── cookie: ftp_admin_v1 = <sessionId>.<expiryMs>.<hmac>
```

Key facts:

| Thing | Value |
|---|---|
| Session cookie | `ftp_admin_v1`, httpOnly, secure, SameSite=strict, 8 h |
| Session record | `admin:session:<id>` in the store — delete it and that browser is logged out instantly |
| Signature | HMAC-SHA256 with `ADMIN_SESSION_SECRET` (server throws at boot if unset) |
| Pending token cookie | `admin_totp_token` — signed, 5 min, kept in the store, bound to hashed IP, single use |
| `admin_totp_pending=ok` | **Only** tells the layout to show the code form. `totpAction` never reads it. |
| Password compare | `safeEqual()` (timing-safe). Login is refused if `ADMIN_PASSWORD` is unset. |
| Backup codes | 8 codes, `XXXX-XXXX`, generated with `crypto.randomInt`, one-time use |
| TOTP window | ±1 step (30 s) |
| One code, one use | A 6-digit code is refused a second time. Unlocking the vault right after login needs the next code (wait up to 30 s) |
| Only way in | The session cookie. A password in a request header is not accepted anywhere (removed Dec 2026) |

Why the pending token matters: the old cookie was the literal string `ok`, so
anyone could type it into dev-tools and reach the 6-digit prompt without ever
knowing the password. Now the token has to be signed by the server, be less
than 5 minutes old, still be in the store, and come from the same network.

---

## 2. Limits and lockout

The admin limits **fail closed**: if the store is down, nobody can log in. That
is on purpose; an outage must never open the door to keys or donor data.

| Limiter | Key | Limit | Window | Behaviour when hit |
|---|---|---|---|---|
| Password attempts per IP | `rate:admin-login:<ipHash>` | 5 | 15 min | `/admin?error=rate` |
| Code attempts per IP | `rate:admin-totp:<ipHash>` | 5 | 15 min | `/admin?step=totp&error=rate` |
| Code attempts, all IPs | `rate:admin-totp:global` | 30 | 15 min | same |
| 2FA disable attempts per IP | `rate:admin-2fa-disable:<ipHash>` | 5 | 15 min | 429 |
| 2FA setup-verify attempts per IP | `rate:admin-2fa-verify:<ipHash>` | 5 | 15 min | 429 (reset on success) |
| Vault unlock attempts per IP | `rate:admin-vault-unlock:<ipHash>` | 5 | 15 min | 429 (reset on success; also 429 while the login lock is on) |

**Lockout.** Every wrong password *or* wrong code (login, vault unlock,
2FA setup-verify, 2FA disable) increments `admin:auth-failures`. At **10** failures (from any IPs combined) the key
`admin:login-lock` is set for **15 minutes** and both steps redirect to
`/admin?error=locked`. A successful login clears the counter. The count is
also mirrored to `AdminAuth.failedAttempts` / `lockedUntil` in Postgres for
the Security tab, but the store is the source of truth.

`<ipHash>` is an HMAC-SHA256 of the address with `VOTE_IP_SALT` as its key, so
raw addresses are never stored. An IPv6 address is cut to its first 64 bits:
one home gets that many addresses and could otherwise use a new one each time.

### Public forms and payments

On the live site every one of these first passes two checks in
`scripts/static-site/lib/api.ts`: 10 calls a minute per visitor and address, and
at most 10,000 bytes. When the limiter, `STATE_STORE` or `VOTE_IP_SALT` is
missing the answer is 503 and nothing is written.

| Endpoint | Key | Limit |
|---|---|---|
| `POST /api/feedback` | `rate:feedback:<ipHash>` | 10 / h |
| `POST /api/suggestions` | `rate:suggestion:<ipHash>` | 3 / h |
| `POST /api/features?id=` | `rate:feature-vote:<ipHash>` | 20 / h, and 10 for one idea in 30 days |
| `POST /api/district-request` | `rate:vote:<ipHash>` | 60 / h, and 10 for one district in 30 days |
| `POST /api/payment/create-order` and `create-subscription` (shared) | `rate:payment-order:<ipHash>` | 10 / h |

These hourly counters fail open: a short database problem must not block people.

---

## 3. What needs more than a session

- `POST /api/admin/2fa/disable` needs a current 6-digit code. It ends every
  session, so you log in again.
- `POST /api/admin/2fa/setup` answers 409 while 2FA is on: disable it first.
- The API-key vault, and the stored login of a service, need a code for a
  10-minute session of their own (`src/lib/vault-session.ts`).
- A scheduled job uses `Authorization: Bearer <CRON_SECRET>`. That opens the job
  routes only, never an admin one.

---

## 4. Revoking sessions

**One browser** — click Logout. That deletes its `admin:session:<id>` and the
cookie.

**Everywhere (lost laptop, suspected leak)** — from a logged-in browser:

```bash
curl -X POST http://localhost:3000/api/admin/security/logout-all \
     -H "Cookie: ftp_admin_v1=<your current cookie>"
# → {"ok":true,"revokedSessions":N,"revokedPending":M}
```

It SCANs and deletes every `admin:session:*` and `admin:totp-pending:*` key.
The Security tab's "Log out all devices" button calls the same route.

**Without any working browser** — with `STATE_STORE=postgres`, in the database:

```sql
DELETE FROM "AdminSetting" WHERE key LIKE 'kv:admin:%';  -- sessions, lock, failure count
```

With Redis, delete the keys `admin:session:*`, `admin:login-lock` and
`admin:auth-failures`.

**Nuclear option** — change `ADMIN_SESSION_SECRET` and restart the app.
Every existing cookie fails its signature check immediately.

---

## 5. Things that go wrong

| Symptom | Cause | Fix |
|---|---|---|
| `/admin?error=locked` | 10 wrong passwords/codes in 15 min (you or an attacker) | wait 15 min, or clear the lock (section 4) |
| `/admin?error=rate` | 5 attempts from your IP in 15 min | wait |
| `/admin?error=config` | `ADMIN_PASSWORD` unset, the store or the database did not answer, or 2FA is on but its secret is missing | check `ADMIN_PASSWORD`, `STATE_STORE` or `REDIS_URL`/`REDIS_TOKEN`, `DATABASE_URL`; the server log says which |
| Code form never appears | layout reads `admin_totp_pending`; cookies blocked or not sent over http | use https (cookies are `secure` in production) |
| Correct code rejected, `error=1` | pending token expired (5 min), or you switched network (IP bound), or the store did not answer | go "Back to password" and log in again |
| Correct code rejected, `error=code` | the code was used already, the phone clock is off by more than 30 s, or `ENCRYPTION_SECRET` differs from the one 2FA was set up with | wait for the next code; set the phone's time to automatic; check the secret |
| Lost phone AND backup codes | — | `npx tsx scripts/turn-off-admin-2fa.ts` shows the state, `--confirm` turns 2FA off, ends every session and writes an audit row. It needs `DATABASE_URL`. Set 2FA up again at once |
| Build fails: "ADMIN_SESSION_SECRET is not set" | `admin-auth.ts` throws at import | set it where the app is built and run, and in CI |

Log events to search for: `admin_totp_pending_rejected`, `admin_login_locked`,
`rate_limit_fail_closed`.

---

## 6. Stored secrets

The 2FA secret, the backup codes, vault keys and service passwords are encrypted
in the database (`src/lib/encryption.ts`, AES-256-GCM: a changed value is refused
instead of read). The key is `ENCRYPTION_SECRET`, and only that: nothing falls
back to the admin password any more.

Values written before December 2026 can still be read. Rewrite them once:

```bash
npx tsx scripts/re-encrypt-secrets.ts            # what would change
npx tsx scripts/re-encrypt-secrets.ts --confirm  # rewrite
```

If some of them were written while `ENCRYPTION_SECRET` was unset, the script
needs the `ADMIN_PASSWORD` of that time. Run it before you change that password.

---

## 7. Environment variables (names only)

`ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `ENCRYPTION_SECRET`, `VOTE_IP_SALT`,
`DATABASE_URL`, and `STATE_STORE=postgres` or `REDIS_URL` + `REDIS_TOKEN`.
