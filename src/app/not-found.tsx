/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// 404 outside a language: nobody knows which one the reader wants, so it says
// it in English and then, shorter, in Hindi and Kannada.
import type { Metadata } from "next";
import { House, MapPinOff, Vote } from "lucide-react";
import ErrorScreen from "@/components/common/ErrorScreen";
import en from "@/dictionaries/en.json";
import { ERROR_TEXT } from "@/i18n/error-text";

export const metadata: Metadata = { title: ERROR_TEXT.en.notFoundTitle, robots: { index: false } };

export default function NotFound() {
  return (
    <ErrorScreen
      icon={MapPinOff}
      title={ERROR_TEXT.en.notFoundTitle}
      body={en.errors.notFoundBody}
      links={[
        { href: "/en", label: ERROR_TEXT.en.home, icon: House },
        { href: "/en/vote-district", label: en.errors.vote, icon: Vote },
      ]}
    >
      <ul style={{ listStyle: "none", margin: "24px 0 0", padding: 0 }}>
        {(["hi", "kn"] as const).map((l) => (
          <li key={l} lang={l} style={{ fontSize: 16, lineHeight: "26px" }}>
            {ERROR_TEXT[l].notFoundTitle}{" "}
            <a href={`/${l}`} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, color: "var(--ftp-brand)" }}>
              {ERROR_TEXT[l].home}
            </a>
          </li>
        ))}
      </ul>
    </ErrorScreen>
  );
}
