/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The site footer, the same on every page: who runs this, the site's own
// pages in three lists, and one line about who built it. The first thing it
// says is that this is not a government website.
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

  const link = (path: string, label: string) => (
    <li key={path}>
      <Link href={`/${locale}/${path}`}>{label}</Link>
    </li>
  );

  return (
    <footer role="contentinfo" className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.footerBrand}>
          <Link href={`/${locale}`} className={styles.footerLogo} aria-label={th("home")} translate="no">
            ForThePeople.in
          </Link>
          <DisclaimerLine />
          <p className={styles.footerNote}>{t("note")}</p>
        </div>

        <nav aria-label={tp("footerNav")} className={styles.footerCols}>
          <div>
            <h2 className={styles.footerColTitle}>{t("explore")}</h2>
            <ul>
              {link("india", t("indiaDashboard"))}
              {link("prices", t("pricesToday"))}
              {link("compare", t("compare"))}
              {link("vote-district", t("voteDistrict"))}
            </ul>
          </div>
          <div>
            <h2 className={styles.footerColTitle}>{t("involved")}</h2>
            <ul>
              {link("support", t("supportProject"))}
              {link("features", t("voteFeatures"))}
              {link("contribute", t("contribute"))}
              {link("feedback", t("feedback"))}
            </ul>
          </div>
          <div>
            <h2 className={styles.footerColTitle}>{t("about")}</h2>
            <ul>
              {link("about", t("aboutUs"))}
              {link("privacy", t("privacy"))}
              {link("disclaimer", t("disclaimer"))}
              <li>
                <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                  {t("github")}
                  {githubStars !== null && (
                    <>
                      <span className={styles.stars} aria-hidden>
                        <Star size={13} />
                        {githubStars.toLocaleString(NUMBER_LOCALE)}
                      </span>
                      <span className="sr-only"> {th("stars", { n: githubStars })}</span>
                    </>
                  )}
                </a>
              </li>
              <li>
                <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
                  {tp("onInstagram")}
                </a>
              </li>
              <TourReplayButton />
            </ul>
          </div>
        </nav>
      </div>

      <div className={styles.footerBottom}>
        <p>
          {t.rich("builtBy", {
            link: (chunks) => (
              <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
                {chunks}
                <span className="sr-only"> {t("linkedinNote")}</span>
              </a>
            ),
          })}
        </p>
        <p>{t("article")}</p>
        <p>{t("connect")}</p>
      </div>
    </footer>
  );
}
