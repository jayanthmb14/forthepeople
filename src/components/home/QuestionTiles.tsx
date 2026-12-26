/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Four questions a reader may have, each with its answer and its day, and
// each opens the page behind it. A question whose figure is missing is left
// out (home-questions.ts).
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { formatDate } from "@/i18n/format-date";
import { intlLocale, NUMBER_LOCALE } from "@/i18n/languages";
import { hueClass } from "@/lib/design/hues";
import type { HomeQuestion } from "./home-questions";
import styles from "./home.module.css";

const LOOK = {
  dam: { emoji: "🌊", hue: "teal", path: "/karnataka/mandya/water" },
  tigers: { emoji: "🐅", hue: "orange", path: "/india/wildlife-tigers" },
  courts: { emoji: "⚖️", hue: "violet", path: "/karnataka/mandya/courts" },
};

export default function QuestionTiles({ locale, questions }: { locale: string; questions: HomeQuestion[] }) {
  const t = useTranslations("page_home.ask");
  const tile = (key: string, href: string, emoji: string, hue: string, answer: string, note: string) => (
    <li key={key}>
      <Link href={href} className={`ftp-card ftp-card-link ${hueClass(hue)} ${styles.ask}`}>
        <span className="ftp-icon-chip" aria-hidden>
          <span className="ftp-emoji">{emoji}</span>
        </span>
        <span className={styles.askWords}>
          <span className={styles.askQuestion}>{t(`${key}.question`)}</span>
          <strong className={styles.askAnswer} data-words={key === "leaders" ? "" : undefined}>
            {answer}
            <ArrowRight size={18} aria-hidden />
          </strong>
          <span className={styles.figureLabel}>{note}</span>
        </span>
      </Link>
    </li>
  );
  return (
    <section aria-labelledby="home-ask" className={styles.asks} data-tour="home-stats">
      <h2 id="home-ask" className="ftp-h2">{t("title")}</h2>
      <ul>
        {questions.map(({ key, value, day }) =>
          tile(
            key,
            `/${locale}${LOOK[key].path}`,
            LOOK[key].emoji,
            LOOK[key].hue,
            t(`${key}.answer`, { n: value.toLocaleString(NUMBER_LOCALE) }),
            key === "tigers" ? t("tigers.note", { year: day.slice(0, 4) }) : formatDate(day, intlLocale(locale), { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }),
          ),
        )}
        {tile("leaders", `/${locale}#live-districts`, "👥", "indigo", t("leaders.answer"), t("leaders.note"))}
      </ul>
    </section>
  );
}
