/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Every India route: gives the browser only the messages its own client
 * components read. Each page sets its own 1120 px width.
 */

import ScopedMessages from "@/i18n/ScopedMessages";

export default async function IndiaLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <ScopedMessages scope="india" locale={locale}>
      {children}
    </ScopedMessages>
  );
}
