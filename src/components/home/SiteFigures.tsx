/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The site in four figures: districts live, states, records, newest data. Each
// has its icon and colour. A figure we do not have is left out.
import { useTranslations } from "next-intl";
import { Clock, Database, Map, MapPin, type LucideIcon } from "lucide-react";
import { formatDate } from "@/i18n/format-date";
import { intlLocale, NUMBER_LOCALE } from "@/i18n/languages";
import { hueClass, type Hue } from "@/lib/design/hues";
import type { PlatformStats } from "./home-types";
import styles from "./home.module.css";

export default function SiteFigures({ locale, stats }: { locale: string; stats: PlatformStats }) {
  const t = useTranslations("page_home");
  const tiles: Array<{ icon: LucideIcon; hue: Hue; value: string | null; label: string }> = [
    { icon: MapPin, hue: "blue", value: String(stats.activeDistricts), label: t("stats.districts", { n: stats.activeDistricts }) },
    { icon: Map, hue: "orange", value: String(stats.states), label: t("stats.states", { n: stats.states }) },
    { icon: Database, hue: "violet", value: stats.dataPoints?.toLocaleString(NUMBER_LOCALE) ?? null, label: t("stats.records") },
    {
      icon: Clock,
      hue: "green",
      value: stats.lastUpdate && formatDate(stats.lastUpdate, intlLocale(locale), { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }),
      label: t("stats.newest"),
    },
  ];
  return (
    <ul className={styles.figures} data-tour="home-stats" aria-label={t("stats.aria")}>
      {tiles.map(
        ({ icon: Icon, hue, value, label }) =>
          value && (
            <li key={label} className={`ftp-card ${hueClass(hue)}`}>
              <span className="ftp-icon-chip" aria-hidden>
                <Icon size={20} />
              </span>
              <span>
                <strong className="ftp-stat-value">{value}</strong>
                <span className={styles.figureLabel}>{label}</span>
              </span>
            </li>
          ),
      )}
    </ul>
  );
}
