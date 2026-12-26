/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The site footer: one slim strip, the same on every page. It says that this
// is not a government website, then links the pages that the header's menu
// does not have. Everything else is in that menu, so it is not repeated here.
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Star } from "lucide-react";
import { NUMBER_LOCALE } from "@/i18n/languages";
import TourReplayButton from "@/components/tour/TourReplayButton";
import DisclaimerLine from "./DisclaimerLine";
import styles from "./chrome.module.css";

const GITHUB_URL = "https://github.com/jayanthmb14/forthepeople";
const INSTAGRAM_URL = "https://www.instagram.com/forthepeople_in/";
const LINKEDIN_URL = "https://www.linkedin.com/in/jayanthmb/";

export interface FooterProps {
  locale: string;
  /** GitHub star count from the server (hourly); null = unknown, no number. */
  githubStars?: number | null;
}

export default function Footer({ locale, githubStars = null }: FooterProps) {
  const t = useTranslations("footer2");
  const th = useTranslations("header");
  const tp = useTranslations("page_home");

  const page = (path: string, label: string) => (
    <li>
      <Link href={`/${locale}/${path}`}>{label}</Link>
    </li>
  );

  return (
    <footer role="contentinfo" className={styles.footer}>
      <div className={styles.footerInner}>
        <DisclaimerLine />
        <nav aria-label={tp("footerNav")}>
          <ul className={styles.footerLinks}>
            {page("about", t("aboutUs"))}
            {page("privacy", t("privacy"))}
            {page("disclaimer", t("disclaimer"))}
            {page("feedback", t("feedback"))}
            {page("contribute", t("contribute"))}
            <li>
              <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                GitHub
                {githubStars !== null && (
                  <>
                    <span className={styles.stars} aria-hidden>
                      <Star size={12} />
                      {githubStars.toLocaleString(NUMBER_LOCALE)}
                    </span>
                    <span className="sr-only"> {th("stars", { n: githubStars })}</span>
                  </>
                )}
              </a>
            </li>
            <li>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            </li>
            <TourReplayButton />
            <li>
              {t.rich("builtBy", {
                link: (chunks) => (
                  <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
                    {chunks}
                    <span className="sr-only"> {t("linkedinNote")}</span>
                  </a>
                ),
              })}
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
