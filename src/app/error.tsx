/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Shown when the language layout itself fails, so the dictionaries may be
// missing: the words come from src/i18n/error-text.ts. It renders inside the
// root layout, so it must not output <html>/<body> (only global-error.tsx does).
"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { House } from "lucide-react";
import ErrorScreen from "@/components/common/ErrorScreen";
import { ERROR_TEXT, errorLang } from "@/i18n/error-text";
import { reportError } from "@/lib/report-error";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lang = errorLang(usePathname() ?? "");
  const t = ERROR_TEXT[lang];
  useEffect(() => reportError(error), [error]);
  return (
    <div lang={lang}>
      <ErrorScreen alert title={t.errorTitle} body={t.errorBody} retry={{ label: t.tryAgain, onClick: reset }} links={[{ href: `/${lang}`, label: t.home, icon: House }]} />
    </div>
  );
}
