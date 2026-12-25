/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// /vote-district — "Which district goes live next, and how do I push mine
// up?" The districts that wait, most votes first, each with a vote button;
// the name opens the district's preview page. `?d=<slug>` (from the site
// search) shows that district. A vote is one POST to /api/district-request;
// the server limits them and answers with the new total. Text: "page_vote".
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { MapPin, ThumbsUp, Vote } from "lucide-react";
import { SearchBox } from "@/components/district/calm-parts";
import { EmptyState, ToolbarButton } from "@/components/district/ui";
import HueIcon from "@/components/site/HueIcon";
import PlainList from "@/components/site/PlainList";
import SiteHeader from "@/components/site/SiteHeader";
import SitePage from "@/components/site/SitePage";
import styles from "@/components/site/site.module.css";
import { useFormat, usePlaceText } from "@/i18n/client";
import { placeName } from "@/i18n/place-name";
import { apiQuery } from "@/lib/api-client";
import { formProblem } from "@/lib/form-problem";
import { districtRequestsUrl } from "@/lib/page-queries";
import { WAITING, voteKey, voteRows, type WaitingDistrict } from "./vote-rows";

interface Requests {
  all?: Array<{ stateName: string; districtName: string; requestCount: number }>;
  /** The counts could not be read; `all` is empty then. */
  error?: boolean;
}

const NO_FILTER = { search: "", state: "all", terms: () => [] };

export default function VoteDistrictPage({ locale }: { locale: string }) {
  const t = useTranslations("page_vote");
  const { number } = useFormat();
  const place = usePlaceText();
  const { data } = useQuery<Requests>(apiQuery<Requests>(districtRequestsUrl));
  const counted = !!data?.all && !data.error;

  const [search, setSearch] = useState("");
  const [state, setState] = useState("all");
  // New totals after a vote from this page.
  const [mine, setMine] = useState<Record<string, number>>({});
  // A vote the server did not take: say so in the row that was pressed.
  const [refused, setRefused] = useState<{ key: string; text: string } | null>(null);
  // The district the last vote was counted for: the thank-you stands in its row.
  const [thanked, setThanked] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);

  // `?d=` is read after the first render: the page is served as a file, so
  // the server never sees it, and the list must stay in the HTML.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("d");
    const d = asked && WAITING.find((w) => w.slug === asked);
    if (!d) return;
    const id = requestAnimationFrame(() => {
      setSearch(d.name);
      setState(d.stateSlug);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const votes: Record<string, number> = {};
  for (const r of data?.all ?? []) votes[voteKey({ stateName: r.stateName, name: r.districtName })] = r.requestCount;
  Object.assign(votes, mine);

  const everyRow = voteRows(WAITING, votes, NO_FILTER);
  const total = everyRow.reduce((sum, d) => sum + d.votes, 0);
  const leader = everyRow[0];
  const stateName = (d: WaitingDistrict) => place.state(d.stateSlug, d.stateName);
  const rows = voteRows(WAITING, votes, { search, state, terms: (d) => [placeName(d, locale), d.stateName, stateName(d)] });
  const states = [...new Map(WAITING.map((d) => [d.stateSlug, stateName(d)]))].sort((a, b) => a[1].localeCompare(b[1]));

  async function vote(d: WaitingDistrict) {
    const key = voteKey(d);
    setSending(key);
    setRefused(null);
    setThanked(null);
    try {
      const res = await fetch("/api/district-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stateName: d.stateName, districtName: d.name }),
      });
      if (!res.ok) {
        setRefused({ key, text: t({ limit: "errRate", off: "errOff", check: "errGeneric", failed: "errGeneric" }[formProblem(res.status)]) });
      } else {
        const body = (await res.json()) as { requestCount?: number };
        if (typeof body.requestCount === "number") setMine((m) => ({ ...m, [key]: body.requestCount! }));
        setThanked(key);
      }
    } catch {
      setRefused({ key, text: t("errGeneric") });
    }
    setSending(null);
  }

  return (
    <main id="main-content" tabIndex={-1}>
      <SitePage hue="amber">
        <SiteHeader
          icon={Vote}
          title={t("title")}
          description={
            counted && total > 0
              ? t("answer", { waiting: number(WAITING.length), votes: number(total), leader: placeName(leader, locale), n: number(leader.votes) })
              : t("description", { n: number(WAITING.length) })
          }
        />

        <div className={styles.filters}>
          <SearchBox value={search} onChange={setSearch} label={t("searchAria")} placeholder={t("searchPlaceholder")} />
          <select value={state} onChange={(e) => setState(e.target.value)} aria-label={t("stateFilterAria")} className="ftp-input">
            <option value="all">{t("allStates")}</option>
            {states.map(([slug, name]) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {rows.length === 0 ? (
          <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />
        ) : (
          <PlainList
            key={state}
            first={8}
            label={t("title")}
            rows={rows.map((d) => {
              const key = voteKey(d);
              return {
                key,
                // Its place among all districts, whatever the filter shows.
                media: d.votes > 0 ? <span className={styles.rank}>{number(1 + everyRow.filter((x) => x.votes > d.votes).length)}</span> : <HueIcon icon={MapPin} size={32} />,
                title: placeName(d, locale),
                href: `/${locale}/${d.stateSlug}/${d.slug}`,
                text: (
                  <>
                    {stateName(d)}
                    {d.votes > 0 && ` · ${t("votes", { n: d.votes })}`}
                    {d.votes > 0 && (
                      <span aria-hidden className={styles.bar}>
                        <span style={{ width: `${(100 * d.votes) / leader.votes}%` }} />
                      </span>
                    )}
                    {thanked === key && <p role="status" style={{ margin: 0, fontWeight: 600, color: "var(--ftp-text)" }}>{t("thanks")}</p>}
                    {refused?.key === key && <p role="alert" className={styles.error}>{refused.text}</p>}
                  </>
                ),
                aside: (
                  <ToolbarButton
                    icon={ThumbsUp}
                    onClick={() => vote(d)}
                    disabled={sending === key}
                    ariaLabel={t("voteAria", { district: placeName(d, locale), state: stateName(d), n: d.votes })}
                  >
                    {t("vote")}
                  </ToolbarButton>
                ),
              };
            })}
          />
        )}
        <p className="ftp-source">
          {t("why")} <Link href={`/${locale}/support?tier=district`}>{t("sponsor")}</Link>
        </p>
      </SitePage>
    </main>
  );
}
