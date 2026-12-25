/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Supporters — "Who keeps this district's page free?"
//
//   title → how many people, how many every month → a card per
//   supporter (initials, kind of support, since when, message, link) → the
//   ways to support as cards, with prices from the checkout config → Share.
//
// Names, messages and links are what each supporter gave us, shown as
// saved. After a payment (?just_paid=true) the list refreshes itself for
// three minutes so the new name shows up.
"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Building2, ExternalLink, Flag, HandHeart, Map as MapIcon, MapPin, Clock, type LucideIcon } from "lucide-react";
import { normalizeSocialLink } from "@/lib/social-link";
import { TIER_CONFIG } from "@/lib/constants/razorpay-plans";
import { useUrlQuery } from "@/hooks/useUrlQuery";
import { API_STALE_MS, apiKey, apiQuery } from "@/lib/api-client";
import { supportersUrl } from "@/lib/page-queries";
import { useDistrictName, useFormat, usePlaceText } from "@/i18n/client";
import { districtNameIn } from "@/i18n/place-name";
import { Card, CardGrid, ErrorBlock, IconChip, Initials, LoadingShell, ModulePage, PageHeader, Pill, Section, useShowAll } from "@/components/district/ui";
import { PageActions } from "@/components/district/page-kit";

interface Contributor {
  id: string;
  name: string;
  amount: number | null;
  tier: string;
  socialLink: string | null;
  socialPlatform: string | null;
  districtName: string | null;
  stateName: string | null;
  stateSlug: string | null;
  districtSlug?: string | null;
  isRecurring: boolean;
  message: string | null;
  createdAt: string;
}

interface Props {
  locale: string;
  stateSlug: string;
  districtSlug: string;
  districtName: string;
  stateName: string;
}

const SPONSOR_MAIL = "mailto:support@forthepeople.in?subject=Corporate%20Sponsorship%20Enquiry";

/** What a supporter keeps free: a district, a state, all of India; a heart for a small gift. */
const KIND_ICON: Record<string, LucideIcon> = { district: MapPin, state: MapIcon, patron: Flag };

function Supporter({ c }: { c: Contributor }) {
  const t = useTranslations("page_contributors");
  const f = useFormat();
  const place = usePlaceText();
  const link = normalizeSocialLink(c.socialLink);
  const kind =
    c.tier === "district" && c.districtName ? t("label.district", { name: c.stateSlug && c.districtSlug ? districtNameIn(f.locale, { slug: c.districtSlug, stateSlug: c.stateSlug, name: c.districtName }) : c.districtName })
    : c.tier === "state" && (c.stateSlug || c.stateName) ? t("label.state", { name: place.state(c.stateSlug ?? c.stateName, c.stateName ?? undefined) })
    : t.has(`label.${c.tier}`) && c.tier !== "district" && c.tier !== "state" ? t(`label.${c.tier}`)
    : t("label.supporter");
  // Older rows hold only the month ("2026-04").
  const since = f.date(c.createdAt, { month: "long", year: "numeric" });
  return (
    <Card as="li" className="ftp-edge-top" style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
      <Initials name={c.name} size={48} />
      <div style={{ flex: "1 1 auto", minWidth: 0 }}>
        <h2 className="ftp-title">{c.name}</h2>
        <div style={{ margin: "4px 0 6px" }}>
          <Pill tone="brand" icon={KIND_ICON[c.tier] ?? HandHeart}>{kind}</Pill>
        </div>
        <p className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>
          {c.isRecurring ? t("monthlySince", { month: since }) : c.amount ? t("onceAmount", { amount: `₹${f.number(c.amount)}`, month: since }) : t("once", { month: since })}
        </p>
        {c.message && <p className="ftp-body" style={{ marginTop: 8, padding: "8px 12px", borderRadius: 10, background: "var(--hue-tint)", overflowWrap: "anywhere" }}>{c.message}</p>}
        {link && (
          <a href={link} target="_blank" rel="nofollow sponsored ugc noopener noreferrer" aria-label={t("profileAria", { name: c.name })} className="ftp-link" style={{ gap: 6, marginBottom: -10 }}>
            {c.socialPlatform && t.has(`social.${c.socialPlatform}`) ? t(`social.${c.socialPlatform}`) : t("social.website")}
            <ExternalLink size={14} aria-hidden />
          </a>
        )}
      </div>
    </Card>
  );
}

/** One way to support: what it keeps free, where the name stands, the price. The whole card is the link. */
function Way({ icon, title, sub, price, href }: { icon: LucideIcon; title: string; sub: string; price?: string; href: string }) {
  const inner = (
    <>
      <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <IconChip icon={icon} size={36} />
        <span className="ftp-title" style={{ flex: "1 1 auto", minWidth: 0 }}>{title}</span>
        <ArrowRight size={16} aria-hidden style={{ flexShrink: 0, color: "var(--hue-deep)" }} />
      </span>
      <span className="ftp-body" style={{ color: "var(--ftp-text-2)", overflowWrap: "anywhere" }}>{sub}</span>
      {price && <span className="ftp-title" style={{ marginTop: "auto", color: "var(--hue-deep)" }}>{price}</span>}
    </>
  );
  const look = { className: "ftp-card ftp-card-link ftp-edge-top", style: { display: "flex", flexDirection: "column", gap: 8, padding: 16, color: "inherit", textDecoration: "none" } as React.CSSProperties };
  return href.startsWith("mailto:") ? <a href={href} {...look}>{inner}</a> : <Link href={href} {...look}>{inner}</Link>;
}

export default function ContributorsClient({ locale, stateSlug, districtSlug, districtName: nameEn, stateName: stateEn }: Props) {
  const t = useTranslations("page_contributors");
  const f = useFormat();
  const place = usePlaceText();
  const name = useDistrictName(stateSlug, districtSlug, nameEn);
  const stateName = place.state(stateSlug, stateEn);
  const justPaid = useUrlQuery().get("just_paid") === "true";
  const queryClient = useQueryClient();
  const [over, setOver] = useState(false);
  const waiting = justPaid && !over;

  // After a payment, refetch every 15 s for 3 minutes so the new name shows up.
  useEffect(() => {
    if (!justPaid) return;
    const interval = setInterval(() => void queryClient.invalidateQueries({ queryKey: apiKey({ url: supportersUrl(stateSlug, districtSlug) }) }), 15_000);
    const timeout = setTimeout(() => {
      clearInterval(interval);
      setOver(true);
    }, 180_000);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [justPaid, queryClient, stateSlug, districtSlug]);

  const { data, isLoading, error } = useQuery<{ contributors: Contributor[] }>({
    ...apiQuery<{ contributors: Contributor[] }>(supportersUrl(stateSlug, districtSlug)),
    staleTime: justPaid ? 0 : API_STALE_MS,
  });

  const all = data?.contributors ?? [];
  const list = useShowAll(all, 6);
  const monthly = all.filter((c) => c.isRecurring).length;
  const price = (tier: string) => t("perMonth", { price: `₹${f.number(TIER_CONFIG[tier].amount)}` });
  const support = `/${locale}/support`;

  return (
    <ModulePage>
      <PageHeader
        title={t("title")}
        description={
          !data ? undefined
          : all.length > 0 ? t("answer", { n: all.length, name, monthly: monthly === all.length ? "all" : monthly === 0 ? "none" : "some", m: monthly })
          : t("answerNone", { name })
        }
        backHref={`/${locale}/${stateSlug}/${districtSlug}`}
      />

      {waiting && (
        <Card role="status" style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 16 }}>
          <IconChip icon={Clock} />
          <div>
            <p className="ftp-title">{t("processingTitle")}</p>
            <p className="ftp-body">{t("processingBody")}</p>
          </div>
        </Card>
      )}

      {isLoading && <LoadingShell rows={3} />}
      {error && <ErrorBlock />}
      {all.length > 0 && (
        <ul className="ftp-grid" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {list.rows.map((c) => <Supporter key={c.id} c={c} />)}
        </ul>
      )}
      {list.button}

      <Section title={t("waysTitle")}>
        <CardGrid cols="repeat(auto-fit, minmax(min(210px, 100%), 1fr))">
          <Way icon={MapPin} title={t("ways.district", { name })} sub={t("ways.districtSub")} price={price("district")} href={`${support}?tier=district&state=${stateSlug}&district=${districtSlug}`} />
          <Way icon={MapIcon} title={t("ways.state", { name: stateName })} sub={t("ways.stateSub", { name: stateName })} price={price("state")} href={`${support}?tier=state&state=${stateSlug}`} />
          <Way icon={Flag} title={t("ways.india")} sub={t("ways.indiaSub")} price={price("patron")} href={`${support}?tier=patron`} />
          <Way icon={Building2} title={t("ways.company")} sub={t("ways.companySub")} href={SPONSOR_MAIL} />
        </CardGrid>
      </Section>

      <div style={{ marginTop: 24 }}>
        <PageActions locale={locale} district={districtSlug} moduleSlug="contributors" compare={false} />
      </div>
    </ModulePage>
  );
}
