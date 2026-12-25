/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The last resort: the root layout failed, so this draws the whole document.
"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import "./globals.css";
import { House } from "lucide-react";
import ErrorScreen from "@/components/common/ErrorScreen";
import { ERROR_TEXT, errorLang } from "@/i18n/error-text";
import { reportError } from "@/lib/report-error";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lang = errorLang(usePathname() ?? "");
  const t = ERROR_TEXT[lang];
  useEffect(() => reportError(error), [error]);
  return (
    <html lang={lang}>
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif" }}>
        <title>{t.errorTitle}</title>
        <ErrorScreen alert title={t.errorTitle} body={t.errorBody} retry={{ label: t.tryAgain, onClick: reset }} links={[{ href: `/${lang}`, label: t.home, icon: House }]} />
      </body>
    </html>
  );
}
