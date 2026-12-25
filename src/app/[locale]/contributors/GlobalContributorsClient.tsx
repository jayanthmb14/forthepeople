/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// /contributors — "Who keeps this site free, and which districts do they
// back?" Everyone in plain lists: supporters of all India (the Founding
// Builder first, as the support page promises), monthly supporters, one-time
// gifts, then the districts with supporters. Text: "page_site-contributors".
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { HandHeart, MapPin } from "lucide-react";
import DistrictLandmark from "@/components/district/DistrictLandmark";
import { ErrorBlock, LoadingShell, PrimaryButton, Section } from "@/components/district/ui";
import HueIcon from "@/components/site/HueIcon";
import PlainList from "@/components/site/PlainList";
import SiteHeader from "@/components/site/SiteHeader";
import SitePage from "@/components/site/SitePage";
import { type AllSupporters } from "@/components/support/OurSupporters";
import SupporterRows from "@/components/support/SupporterRows";
import { groupSupporters } from "@/components/support/supporter-order";
import { useFormat, usePlaceText } from "@/i18n/client";
import { placeName } from "@/i18n/place-name";
import { apiQuery } from "@/lib/api-client";
import { allSupportersUrl, supportersByDistrictUrl } from "@/lib/page-queries";
import { getDistrictHue } from "@/lib/design/hues";
import { getDistrict } from "@/lib/constants/districts";
import { TIER_CONFIG } from "@/lib/constants/razorpay-plans";

interface DistrictRanking {
  districtName: string;
  districtSlug: string;
  stateName: string;
  stateSlug: string;
  count: number;
  monthlyTotal: number;
}
interface Rankings {
  /** Live districts, the most supported first. */
  rankings: DistrictRanking[];
  /** Districts that are not on the site yet. */
  awaitingLaunch: DistrictRanking[];
}

export default function GlobalContributorsClient({ locale }: { locale: string }) {
  const t = useTranslations("page_site-contributors");
  const { number } = useFormat();
  const place = usePlaceText();
  const inr = (n: number) => `₹${number(n)}`;

  const { data, isLoading, error, refetch } = useQuery<AllSupporters>(apiQuery<AllSupporters>(allSupportersUrl));
  const { data: ranked } = useQuery<Rankings>(apiQuery<Rankings>(supportersByDistrictUrl));

  const groups = groupSupporters(data?.subscribers ?? [], data?.oneTime ?? []);
  const monthly = data?.subscribersTotal ?? data?.subscribers.length ?? 0;
  const total = monthly + (data?.oneTimeTotal ?? data?.oneTime.length ?? 0);
  const districtRow = (live: boolean) => (r: DistrictRanking) => {
    const d = getDistrict(r.stateSlug, r.districtSlug);
    const supporters = t("contributors", { n: r.count });
    return {
      key: r.districtSlug,
      hue: getDistrictHue(r.districtSlug),
      media: live ? (
        <span aria-hidden className="ftp-icon-chip" style={{ width: 40, height: 40 }}>
          <DistrictLandmark slug={r.districtSlug} />
        </span>
      ) : (
        <HueIcon icon={MapPin} />
      ),
      title: t("districtPlace", { district: d ? placeName(d, locale) : r.districtName, state: place.state(r.stateSlug, r.stateName) }),
      href: live ? `/${locale}/${r.stateSlug}/${r.districtSlug}/contributors` : undefined,
      text: live ? supporters : t("awaitingRow", { supporters }),
      aside: t("perMonth", { amount: inr(r.monthlyTotal) }),
    };
  };
  const districts = [...(ranked?.rankings ?? []).map(districtRow(true)), ...(ranked?.awaitingLaunch ?? []).map(districtRow(false))];

  return (
    <main id="main-content" tabIndex={-1}>
      <SitePage hue="pink">
        <SiteHeader
          icon={HandHeart}
          title={t("title")}
          description={total > 0 ? t("answer", { n: total, m: monthly }) : t("description")}
          meta={total > 0 ? t("srcRecords") : undefined}
        >
          <PrimaryButton href={`/${locale}/support`}>{t("join", { amount: inr(TIER_CONFIG.district.amount) })}</PrimaryButton>
        </SiteHeader>

        {isLoading && <LoadingShell rows={6} />}
        {error && <ErrorBlock onRetry={() => refetch()} />}

        {groups.india.length > 0 && (
          <Section title={t("indiaTitle")}>
            <SupporterRows list={groups.india} label={t("indiaTitle")} />
          </Section>
        )}
        {groups.monthly.length > 0 && (
          <Section title={t("subsTitle")}>
            <SupporterRows list={groups.monthly} label={t("subsTitle")} />
            <p className="ftp-source">{t("badgesNote")}</p>
          </Section>
        )}
        {groups.once.length > 0 && (
          <Section title={t("oneTimeTitle")}>
            <SupporterRows list={groups.once} label={t("oneTimeTitle")} />
          </Section>
        )}
        {districts.length > 0 && (
          <Section title={t("districtsTitle")}>
            <PlainList rows={districts} label={t("districtsTitle")} />
          </Section>
        )}
      </SitePage>
    </main>
  );
}
