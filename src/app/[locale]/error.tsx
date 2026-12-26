/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Error boundary inside a language: renders within the locale layout (no
// <html>/<body>), so the message follows the reader's language.
"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import { House } from "lucide-react";
import ErrorScreen from "@/components/common/ErrorScreen";
import { reportError } from "@/lib/report-error";

export default function LocaleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errors");
  const tk = useTranslations("kit");
  const locale = useLocale();
  useEffect(() => reportError(error), [error]);
  return (
    <ErrorScreen
      alert
      title={t("errorTitle")}
      body={t("errorBody")}
      note={error.digest ? t("errorId", { id: error.digest }) : undefined}
      retry={{ label: tk("tryAgain"), onClick: reset }}
      links={[{ href: `/${locale}`, label: t("home"), icon: House }]}
    />
  );
}
