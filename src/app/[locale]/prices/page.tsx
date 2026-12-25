/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// /prices — "What do gold, silver, fuel, the dollar and the share market
// cost, and are they going up or down?" One line per price; opening it shows
// the last 3 months, the earlier values and the source. Data: IBJA and Yahoo
// Finance (src/lib/markets/prices.ts) and PPAC for petrol and diesel
// (src/lib/markets/fuel.ts). A price whose source failed says so; it is never
// an old or invented number. Text: "page_prices".
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Coins } from "lucide-react";
import { EmptyState, Section } from "@/components/district/ui";
import { FuelPump } from "@/components/home/HomeGlyphs";
import PriceRow from "@/components/prices/PriceRow";
import { makePriceViewBuilder } from "@/components/prices/price-view";
import styles from "@/components/prices/prices.module.css";
import PlainList from "@/components/site/PlainList";
import SiteHeader from "@/components/site/SiteHeader";
import SitePage from "@/components/site/SitePage";
import siteStyles from "@/components/site/site.module.css";
import PageData from "@/components/providers/PageData";
import NationalSupporters from "@/components/support/NationalSupporters";
import { dateFormatter } from "@/i18n/format-date";
import { NUMBER_LOCALE, intlLocale } from "@/i18n/languages";
import { fuelForPages } from "@/lib/markets/fuel-cached";
import { getPricesSnapshot, PRICE_ITEMS, type PriceGroup } from "@/lib/markets/prices";
import { topSupportersUrl } from "@/lib/page-queries";
import { sharePreview } from "@/lib/share-preview";

export const revalidate = 900; // 15 min, the same as the snapshot's market-hours cache

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "page_prices" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...sharePreview({ locale, path: "/prices", title, description }) };
}

const GROUPS: Array<{ key: PriceGroup; title: string }> = [
  { key: "metals", title: "groupMetals" },
  { key: "money", title: "groupMoney" },
  { key: "shares", title: "groupShares" },
];

export default async function PricesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "page_prices" });
  // Next's data cache, not Redis, so this page stays statically generated.
  const [snap, fuel] = await Promise.all([getPricesSnapshot(), fuelForPages()]);
  const build = makePriceViewBuilder(t, locale);
  const anyData = Object.keys(snap.series).length > 0;
  const rupees = new Intl.NumberFormat(NUMBER_LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fuelDay = fuel && dateFormatter(intlLocale(locale), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${fuel.asOf}T00:00:00Z`));
  const b = (c: React.ReactNode) => <strong>{c}</strong>;

  return (
    <main id="main-content" tabIndex={-1}>
      <SitePage hue="amber">
        <SiteHeader icon={Coins} title={t("title")} description={t("description")} meta={t("notAdvice")} />

        {anyData ? (
          GROUPS.map((g) => (
            <Section key={g.key} title={t(g.title)}>
              <div className={`ftp-card ${styles.list}`}>
                {PRICE_ITEMS.filter((i) => i.group === g.key).map((item) => (
                  <PriceRow key={item.key} view={build(item, snap.series[item.key])} />
                ))}
              </div>
              {g.key === "metals" && <p className="ftp-source">{t("shopNote")}</p>}
            </Section>
          ))
        ) : (
          <EmptyState title={t("allMissingTitle")} body={t("allMissingBody")} />
        )}

        {fuel && (
          <Section title={t("groupFuel")}>
            <PlainList
              label={t("groupFuel")}
              rows={fuel.cities.map((c) => ({
                key: c.city,
                hue: "green" as const,
                media: <FuelPump size={32} />,
                title: t(`city_${c.city}`),
                text: t("fuelRow", { petrol: `₹${rupees.format(c.petrol)}`, diesel: `₹${rupees.format(c.diesel)}` }),
              }))}
            />
            <p className="ftp-source">
              {t("fuelSource", { date: fuelDay ?? "" })}{" "}
              <a href={fuel.sources.ppacHome} target="_blank" rel="noopener noreferrer">
                {t("checkLink")}
              </a>
            </p>
          </Section>
        )}

        <details className="ftp-fold" style={{ marginTop: 32 }}>
          <summary>{t("verifyTitle")}</summary>
          <div className={`ftp-fold-body ${siteStyles.prose}`}>
            <p>{t("verifyIntro")}</p>
            <ul>
              {(["verifyIbja", "verifyBse", "verifyNse", "verifyFbil", "verifyYahoo"] as const).map((k) => (
                <li key={k}>{t.rich(k, { b })}</li>
              ))}
            </ul>
            <p>{t("verifyCadence")}</p>
          </div>
        </details>

        <PageData queries={[{ url: topSupportersUrl }]}>
          <NationalSupporters />
        </PageData>
      </SitePage>
    </main>
  );
}
