/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Adds one part's text to the text the page around it already has. (The
// library's own provider replaces the parent's messages, so every level had to
// send the shared text again.)
"use client";
import { NextIntlClientProvider, useLocale, useMessages, type AbstractIntlMessages } from "next-intl";
import { useMemo } from "react";

export default function MoreMessages({ messages, children }: { messages: AbstractIntlMessages; children: React.ReactNode }) {
  const around = useMessages();
  const locale = useLocale();
  const all = useMemo(() => ({ ...around, ...messages }), [around, messages]);
  return (
    <NextIntlClientProvider locale={locale} messages={all} timeZone="Asia/Kolkata">
      {children}
    </NextIntlClientProvider>
  );
}
