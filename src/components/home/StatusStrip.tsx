/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Today's date, the time in India and whether the share market is open: one
// line above the prices on the home page, nowhere else.
//
//  - Date and time are IST and in the page language; the clock moves once a
//    minute. They are drawn only in the browser: the page is pre-rendered,
//    so a server time would be wrong.
//  - Share market: said only when it is certain (status-strip.ts). The
//    prices snapshot is asked for only during trading hours on a weekday,
//    at most every 10 minutes.
"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useFormat } from "@/i18n/client";
import { isNseHours, marketStatus, type MarketQuote } from "./status-strip";
import styles from "./chrome.module.css";

// ── The clock: one tick per minute, shared by every subscriber ─────────

const clockListeners = new Set<() => void>();
let clockTimer: number | null = null;

function subscribeClock(cb: () => void) {
  clockListeners.add(cb);
  if (clockTimer === null) {
    const tick = () => {
      clockListeners.forEach((l) => l());
      // Re-align to the next minute boundary every time.
      clockTimer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    clockTimer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
  }
  return () => {
    clockListeners.delete(cb);
    if (clockListeners.size === 0 && clockTimer !== null) {
      window.clearTimeout(clockTimer);
      clockTimer = null;
    }
  };
}
/** The current minute (a number, so React sees no change within a minute). */
const readMinute = () => Math.floor(Date.now() / 60_000);

// ── The market quote: fetched only in trading hours, cached 10 minutes ─

let quote: MarketQuote | null = null;
let quoteAt = 0;
let quoteLoading = false;
const quoteListeners = new Set<() => void>();

function subscribeQuote(cb: () => void) {
  quoteListeners.add(cb);
  return () => {
    quoteListeners.delete(cb);
  };
}

function loadQuote() {
  if (quoteLoading || (quoteAt && Date.now() - quoteAt < 10 * 60_000)) return;
  quoteLoading = true;
  fetch("/api/data/prices")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { fetchedAt?: string; series?: Record<string, { asOf?: string | null } | undefined> } | null) => {
      const s = j?.series;
      const asOf = s?.sensex?.asOf ?? s?.nifty?.asOf ?? null;
      quote = j ? { quoteAsOf: asOf, fetchedAt: j.fetchedAt ?? null } : null;
    })
    .catch(() => {
      quote = null;
    })
    .finally(() => {
      quoteAt = Date.now();
      quoteLoading = false;
      quoteListeners.forEach((l) => l());
    });
}

export default function StatusStrip() {
  const t = useTranslations("header.strip");
  const locale = useLocale();
  const fmt = useFormat();

  const minute = useSyncExternalStore(subscribeClock, readMinute, () => null);
  const now = minute === null ? null : minute * 60_000;
  const q = useSyncExternalStore(subscribeQuote, () => quote, () => null);
  const quoteKnown = useSyncExternalStore(subscribeQuote, () => quoteAt > 0, () => false);

  // Ask for the quote only while the market could be open.
  const inHours = now !== null && isNseHours(now);
  useEffect(() => {
    if (inHours) loadQuote();
  }, [inHours, minute]);

  const market = now === null ? null : marketStatus(now, inHours ? (quoteKnown ? q : null) : null);

  return (
    <div className={styles.strip} role="group" aria-label={t("region")}>
      {now === null ? (
        // Same height before the browser knows the time: no layout jump.
        <span aria-hidden>&nbsp;</span>
      ) : (
        <>
          <time dateTime={new Date(now).toISOString()}>{fmt.date(now, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</time>
          <span>{t("time", { time: fmt.time(now, { hour: "numeric", minute: "2-digit" }) })}</span>
          {market && (
            <Link href={`/${locale}/prices`} title={t("marketTitle")}>
              {market === "open" ? t("marketOpen") : t("marketClosed")}
            </Link>
          )}
        </>
      )}
    </div>
  );
}
