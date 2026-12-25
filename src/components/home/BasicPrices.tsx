/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// What gold, silver, petrol and diesel cost, one still line under the search:
// a small drawing, the price, its unit and its day. The whole line opens the
// prices page. An old or missing price is left out (home-picks.ts).
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { formatDate } from "@/i18n/format-date";
import { intlLocale, NUMBER_LOCALE } from "@/i18n/languages";
import { hueClass } from "@/lib/design/hues";
import { FuelPump, GoldCoin, SilverBar } from "./HomeGlyphs";
import type { BasicPrice } from "./home-types";
import styles from "./home.module.css";

const PICTURE = { gold24: GoldCoin, silver: SilverBar, petrol: FuelPump, diesel: FuelPump };
const HUE = { gold24: "amber", silver: "slate", petrol: "green", diesel: "violet" };

export default function BasicPrices({ locale, prices }: { locale: string; prices: BasicPrice[] }) {
  const t = useTranslations("page_home");
  if (prices.length === 0) return null;
  return (
    <section aria-label={t("prices.title")} className={`ftp-card ${styles.prices}`}>
      <ul>
        {prices.map((p) => {
          const Picture = PICTURE[p.key];
          return (
            <li key={p.key} className={hueClass(HUE[p.key])}>
              <Picture size={28} />
              <span>
                <span className={styles.priceName}>{t(`prices.${p.key}`)}</span>
                <span className="ftp-num">
                  <strong>₹{p.value.toLocaleString(NUMBER_LOCALE, { minimumFractionDigits: p.decimals, maximumFractionDigits: p.decimals })}</strong> {t(`prices.${p.key}Unit`)}
                </span>
                <span className={styles.priceDay}>{formatDate(`${p.day}T00:00:00Z`, intlLocale(locale), { day: "numeric", month: "short", timeZone: "UTC" })}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <Link href={`/${locale}/prices`} className="ftp-more">
        {t("prices.all")}
        <ArrowRight size={16} aria-hidden />
      </Link>
    </section>
  );
}
