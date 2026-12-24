/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The way in: type a district (HomeSearch) or use the phone's location. The
// answer to the second comes up in one card (LocateResult).
"use client";

import { useTranslations } from "next-intl";
import { LocateFixed } from "lucide-react";
import { ToolbarButton } from "@/components/district/ui";
import HomeSearch, { HOME_SEARCH_ID } from "./HomeSearch";
import LocateResult from "./LocateResult";
import { useLocate } from "./useLocate";
import styles from "./home.module.css";

export default function HomeFind() {
  const t = useTranslations("locate");
  const loc = useLocate();
  return (
    <>
      <div className={styles.find} data-tour="home-search">
        <HomeSearch />
        <ToolbarButton icon={LocateFixed} onClick={loc.locate} disabled={loc.busy}>
          {loc.busy ? t("findingYou") : t("useLocation")}
        </ToolbarButton>
      </div>
      {loc.status.kind !== "idle" && loc.status.kind !== "locating" && (
        <LocateResult
          floating
          status={loc.status}
          onClose={loc.reset}
          onRetry={loc.locate}
          onChooseInstead={() => {
            loc.reset();
            document.getElementById(HOME_SEARCH_ID)?.focus();
          }}
        />
      )}
    </>
  );
}
