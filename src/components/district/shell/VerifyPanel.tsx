/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ═══════════════════════════════════════════════════════════════════════
//  VerifyPanel — "How we know this", at the end of every district page
// ═══════════════════════════════════════════════════════════════════════
//
//  Closed until the reader opens it. Inside, three short parts:
//    Source  who publishes the data, and the official portal
//    Checks  one line per dataset (date, how often, on time?), and whether
//            a second source agrees when /api/data/verification answers
//    Limits  estimates, and "check the official source before you act"
//  On the overview the checks are one summary line; the "All sources" page
//  has every topic in full. The page's own report link is right below.
//
//  Anchor #verify: "How we check" in the notice above and the home page
//  link here. The panel opens itself when the reader arrives by that link.
"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, ExternalLink } from "lucide-react";
import { topicSummary } from "@/lib/freshness";
import { useFreshness, type DatasetFreshness } from "@/hooks/useFreshness";
import { useDistrictName, useFormat } from "@/i18n/client";
import { useSourceText } from "@/components/money/useMoney";
import { districtRoute } from "./path";
import { periodText } from "./period";
import { modulePortal, moduleSourceNames } from "./sources";
import { useVerification } from "./useVerification";
import { checkKind, summariseVerification, verificationFor, type DatasetVerification } from "./verification";

const DAY = { day: "numeric", month: "short", year: "numeric" } as const;
// Topics that are not collected are named in the line above.
const CHECK_ORDER = ["verified", "single-source", "disagreement", "unchecked"] as const;

function useDateText() {
  const f = useFormat();
  const tv = useTranslations("page_verify");
  return (d: DatasetFreshness): string | null => periodText(d, tv) ?? (d.dataDate ? f.date(d.dataDate, DAY) : null);
}

/** One dataset: its date, how often it should change, whether it is on time, and what a second source says. */
function DatasetLine({ d, v }: { d: DatasetFreshness; v: DatasetVerification | null }) {
  const tv = useTranslations("page_verify");
  const td = useTranslations("page_district-shell");
  const f = useFormat();
  const dateText = useDateText()(d);
  const status = d.status === "late" ? tv("status.late", { n: d.lateByDays ?? 1 }) : tv(`status.${d.status}`);
  const agreed = v ? v.checks.filter((c) => c.agreed === true && c.independent).length : 0;
  const compared = !v
    ? null
    : v.status !== "verified"
      ? td(`verify.text.${v.status}`)
      : agreed >= 2
        ? td("verify.text.verified", { n: agreed })
        : td("verify.text.verifiedGeneric");

  return (
    <li className="ftp-how-item">
      <strong>{tv(`dataset.${d.key}`)}</strong>
      <span>{[dateText, status, `${tv("col.every")}: ${tv(`every.${d.every}`)}`].filter(Boolean).join(" · ")}</span>
      <span>
        {d.estimate ? tv("method.estimate") : tv(`method.${d.method}`)}
        {d.lastChecked && ` · ${tv("col.checked")}: ${f.date(d.lastChecked, DAY)}`}
      </span>
      {compared && (
        <span>
          {compared}{" "}
          {/* Only a real comparison says "agrees" / "does not agree". */}
          {v?.checks
            .map((c) => {
              const said = td(`verify.${checkKind(c, v.status)}`, { source: c.source });
              return c.checkedAt ? `${said} (${td("verify.checkedOn", { date: f.date(c.checkedAt, DAY) })})` : said;
            })
            .join(" · ")}
        </span>
      )}
    </li>
  );
}

export default function VerifyPanel({
  stateSlug,
  districtSlug,
  variant,
}: {
  stateSlug: string;
  districtSlug: string;
  /** "overview" sums up every topic; otherwise the open topic's datasets. */
  variant?: "overview";
}) {
  const tv = useTranslations("page_verify");
  const td = useTranslations("page_district-shell");
  const src = useSourceText();
  const locale = useLocale();
  const route = districtRoute(usePathname());
  const fresh = useFreshness(stateSlug, districtSlug);
  const verification = useVerification(stateSlug, districtSlug);
  const district = useDistrictName(stateSlug, districtSlug);
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const page = new ResizeObserver(() => ref.current?.scrollIntoView());
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    let timer = 0;
    const stop = () => {
      page.disconnect();
      window.clearTimeout(timer);
      inputs.forEach((name) => window.removeEventListener(name, stop));
    };
    const openFromLink = () => {
      if (window.location.hash !== "#verify") return;
      stop();
      ref.current?.setAttribute("open", "");
      // The page grows when the panel opens and while its data loads: keep
      // the panel in place for five seconds, or until the reader moves.
      page.observe(document.body);
      timer = window.setTimeout(stop, 5000);
      inputs.forEach((name) => window.addEventListener(name, stop, { passive: true }));
    };
    openFromLink();
    window.addEventListener("hashchange", openFromLink);
    return () => {
      stop();
      window.removeEventListener("hashchange", openFromLink);
    };
  }, []);

  const isOverview = variant === "overview";
  const topic = isOverview ? null : route.module;
  const base = `/${locale}/${stateSlug}/${districtSlug}`;
  const own = topic ? fresh.datasetsFor(topic) : [];
  const shown = own.filter((d) => d.status !== "not_collected");
  const absent = own.filter((d) => d.status === "not_collected");
  const portal = topic ? modulePortal(topic, stateSlug, districtSlug) : null;
  const sources = topic ? moduleSourceNames(topic, stateSlug, districtSlug).map(src.name).join(", ") : "";

  const compared = isOverview && verification ? summariseVerification(fresh.datasets.map((d) => verificationFor(verification, d))) : null;
  const waiting = (isOverview || own.length === 0) && fresh.loading && fresh.datasets.length === 0;

  return (
    <details ref={ref} id="verify" className="ftp-how" data-tour="district-verify">
      <summary className="ftp-how-summary">
        <h2 className="ftp-how-title">{tv("title")}</h2>
        <ChevronDown size={20} aria-hidden className="ftp-how-chevron" />
      </summary>

      <div className="ftp-how-body">
        <h3>{tv("part.source")}</h3>
        {sources && <p>{sources}</p>}
        <ul className="ftp-how-links">
          {portal && (
            <li>
              <a href={portal} target="_blank" rel="noopener noreferrer" aria-label={tv("portalAria")}>
                {tv("portal")}
                <ExternalLink size={14} aria-hidden />
              </a>
            </li>
          )}
          {topic !== "data-sources" && (
            <li>
              <Link href={`${base}/data-sources`}>{tv("allSources", { district })}</Link>
            </li>
          )}
          {topic !== "update-log" && (
            <li>
              <Link href={`${base}/update-log`}>{tv("changes")}</Link>
            </li>
          )}
        </ul>

        {(isOverview || own.length > 0) && <h3>{tv("part.checks")}</h3>}
        {waiting && <p aria-live="polite">{tv("loading")}</p>}
        {fresh.error && fresh.datasets.length === 0 && <p>{tv("failed")}</p>}
        {shown.length > 0 && (
          <ul className="ftp-how-list">
            {shown.map((d) => (
              <DatasetLine key={d.key} d={d} v={verificationFor(verification, d)} />
            ))}
          </ul>
        )}
        {absent.length > 0 && <p>{tv("absent", { names: absent.map((d) => tv(`dataset.${d.key}`)).join(", ") })}</p>}
        {isOverview && fresh.datasets.length > 0 && <p>{tv("summary", { ...topicSummary(fresh.datasets), district })}</p>}
        {compared && (
          <p>
            {td("verify.summaryTitle")}{" "}
            {CHECK_ORDER.filter((s) => compared[s] > 0)
              .map((s) => td(`verify.summary.${s}`, { n: compared[s] }))
              .join(" · ")}
          </p>
        )}

        <h3>{tv("part.limits")}</h3>
        <p>
          {shown.some((d) => d.estimate) && `${tv("estimate")} `}
          {tv("limits")}
        </p>
      </div>
    </details>
  );
}
