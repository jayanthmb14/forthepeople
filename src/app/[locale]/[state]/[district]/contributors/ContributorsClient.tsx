/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Supporters — "Who keeps this district's page free?"
//
//   title → how many people, how many every month → one plain list of
//   supporters (kind of support, since when, their message, their link) →
//   the ways to support, with prices from the checkout config → Share.
//
// Names, messages and links are what each supporter gave us, shown as
// saved. After a payment (?just_paid=true) the list refreshes itself for
// three minutes so the new name shows up.
"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { normalizeSocialLink } from "@/lib/social-link";
import { TIER_CONFIG } from "@/lib/constants/razorpay-plans";
import { useUrlQuery } from "@/hooks/useUrlQuery";
import { API_STALE_MS, apiKey, apiQuery } from "@/lib/api-client";
import { supportersUrl } from "@/lib/page-queries";
import { useDistrictName, useFormat, usePlaceText } from "@/i18n/client";
import { districtNameIn } from "@/i18n/place-name";
import { Card, ErrorBlock, LoadingShell, ModulePage, PageHeader, Section, useShowAll } from "@/components/district/ui";
import { PageActions } from "@/components/district/page-kit";
import { Row, Rows } from "@/components/services-2/rows";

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

function Supporter({ c, first }: { c: Contributor; first: boolean }) {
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
    <li style={{ padding: 16, borderTop: first ? 0 : "1px solid var(--ftp-border)" }}>
      <h2 className="ftp-title">{c.name}</h2>
      <p className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>
        {kind} · {c.isRecurring ? t("monthlySince", { month: since }) : c.amount ? t("onceAmount", { amount: `₹${f.number(c.amount)}`, month: since }) : t("once", { month: since })}
      </p>
      {c.message && <p className="ftp-body ftp-prose" style={{ marginTop: 4 }}>{c.message}</p>}
      {link && (
        <a
          href={link}
          target="_blank"
          rel="nofollow sponsored ugc noopener noreferrer"
          aria-label={t("profileAria", { name: c.name })}
          className="ftp-body"
          style={{ display: "inline-flex", alignItems: "center", minHeight: 44, marginBottom: -12, color: "var(--ftp-brand)", textDecoration: "underline" }}
        >
          {c.socialPlatform && t.has(`social.${c.socialPlatform}`) ? t(`social.${c.socialPlatform}`) : t("social.website")}
        </a>
      )}
    </li>
  );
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
  const list = useShowAll(all, 8);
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
        <Card role="status" style={{ marginBottom: 16 }}>
          <p className="ftp-title">{t("processingTitle")}</p>
          <p className="ftp-body">{t("processingBody")}</p>
        </Card>
      )}

      {isLoading && <LoadingShell rows={3} />}
      {error && <ErrorBlock />}
      {all.length > 0 && (
        <Card padding={0}>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {list.rows.map((c, i) => <Supporter key={c.id} c={c} first={i === 0} />)}
          </ul>
        </Card>
      )}
      {list.button}

      <Section title={t("waysTitle")}>
        <Rows>
          <Row title={t("ways.district", { name })} sub={t("ways.districtSub")} aside={price("district")} href={`${support}?tier=district&state=${stateSlug}&district=${districtSlug}`} />
          <Row title={t("ways.state", { name: stateName })} sub={t("ways.stateSub", { name: stateName })} aside={price("state")} href={`${support}?tier=state&state=${stateSlug}`} />
          <Row title={t("ways.india")} sub={t("ways.indiaSub")} aside={price("patron")} href={`${support}?tier=patron`} />
          <Row title={t("ways.company")} sub={t("ways.companySub")} href={SPONSOR_MAIL} />
        </Rows>
      </Section>

      <div style={{ marginTop: 24 }}>
        <PageActions locale={locale} district={districtSlug} moduleSlug="contributors" compare={false} />
      </div>
    </ModulePage>
  );
}
