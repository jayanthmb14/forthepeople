/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// "Independent. Not a government website." One quiet line under the title of
// the home, district and India pages, and in every footer. It is always
// there: nothing to close, nothing to remember.
import { useTranslations } from "next-intl";
import styles from "./chrome.module.css";

export default function DisclaimerLine() {
  const t = useTranslations("disclaimer");
  return <p className={styles.independent}>{t("short")}</p>;
}
