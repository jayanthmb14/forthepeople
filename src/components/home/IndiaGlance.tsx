/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Four national figures that stay true until the Constitution or the map
// changes, one line with their sources, and the way to the India page, in one
// card under the colours of the flag. A figure whose row is missing is left out.
import { useTranslations } from "next-intl";
import { intlLocale } from "@/i18n/languages";
import { formatDate } from "@/i18n/format-date";
import { Armchair, ArrowRight, Languages, Map, Ruler } from "lucide-react";
import { PrimaryButton } from "@/components/district/ui";
import { hueClass } from "@/lib/design/hues";
import { sourceText } from "@/components/india/figure-text";
import { sourceLine } from "./home-picks";
import type { IndiaFigure } from "./home-types";
import styles from "./home.module.css";

const LOOK = {
  states: { icon: Map, hue: "orange" },
  seats: { icon: Armchair, hue: "indigo" },
  languages: { icon: Languages, hue: "pink" },
  area: { icon: Ruler, hue: "green" },
};

export default function IndiaGlance({ locale, figures }: { locale: string; figures: IndiaFigure[] }) {
  const t = useTranslations("page_home");
  const tIndia = useTranslations("page_india");
  const date = (iso: string) => formatDate(iso, intlLocale(locale), { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  const { sources, checked } = sourceLine(figures);
  return (
    <section id="explore-india" data-section="" data-tour="home-india" aria-labelledby="explore-india-title" className={`ftp-card ${styles.india}`}>
      <div className={styles.indiaHead}>
        <div>
          <h2 id="explore-india-title" className="ftp-h2">{t("india.title")}</h2>
          <p>{t("india.body")}</p>
        </div>
        <PrimaryButton href={`/${locale}/india`}>
          {t("india.cta")}
          <ArrowRight size={16} aria-hidden />
        </PrimaryButton>
      </div>
      {figures.length > 0 && (
        <>
          <ul className={styles.indiaFigures}>
            {figures.map((f) => {
              const { icon: Icon, hue } = LOOK[f.id];
              return (
                <li key={f.id} className={hueClass(hue)}>
                  <span className="ftp-icon-chip" aria-hidden>
                    <Icon size={20} />
                  </span>
                  <span>
                    <strong className="ftp-stat-value">
                      {f.id === "states" ? `${f.values.a} + ${f.values.b}` : f.values.n}
                      {f.id === "area" && <small> {t("india.areaUnit")}</small>}
                    </strong>
                    <span className={styles.figureLabel}>{t(`india.fig.${f.id}`)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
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
    </section>
  );
}
