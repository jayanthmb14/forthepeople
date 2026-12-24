/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Four national figures that stay true until the Constitution or the map
// changes, one line with their sources, and the way to the India page. A
// figure whose row is missing is left out.
import { useTranslations } from "next-intl";
import { intlLocale } from "@/i18n/languages";
import { formatDate } from "@/i18n/format-date";
import { StatStrip, StatTile, ToolbarButton } from "@/components/district/ui";
import { sourceText } from "@/components/india/figure-text";
import siteStyles from "@/components/site/site.module.css";
import { sourceLine } from "./home-picks";
import type { IndiaFigure } from "./home-types";

export default function IndiaGlance({ locale, figures }: { locale: string; figures: IndiaFigure[] }) {
  const t = useTranslations("page_home");
  const tIndia = useTranslations("page_india");
  const date = (iso: string) => formatDate(iso, intlLocale(locale), { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  const { sources, checked } = sourceLine(figures);
  return (
    <div data-tour="home-india">
      <p className={siteStyles.prose} style={{ margin: "0 0 12px" }}>{t("india.body")}</p>
      {figures.length > 0 && (
        <>
          <StatStrip>
            {figures.map((f) => (
              <StatTile
                key={f.id}
                label={t(`india.fig.${f.id}`)}
                value={f.id === "states" ? `${f.values.a} + ${f.values.b}` : f.values.n}
                unit={f.id === "area" ? t("india.areaUnit") : undefined}
              />
            ))}
          </StatStrip>
          <p className="ftp-source">
            {t("india.sources")}{" "}
            {sources.map((s, i) => (
              <span key={s.name}>
                {i > 0 && ", "}
                {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{sourceText(tIndia, s.name)}</a> : sourceText(tIndia, s.name)}
              </span>
            ))}
            {checked && <> · {t("india.checked", { date: date(checked) })}</>}
          </p>
        </>
      )}
      <div className="ftp-page-actions">
        <ToolbarButton href={`/${locale}/india`}>{t("india.cta")}</ToolbarButton>
      </div>
    </div>
  );
}
