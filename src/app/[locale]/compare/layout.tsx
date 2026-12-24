/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Sends this page only the message namespaces it reads (src/i18n/ScopedMessages.tsx).
import PageData from "@/components/providers/PageData";
import ScopedMessages from "@/i18n/ScopedMessages";
import { INDIA_STATES } from "@/lib/constants/districts";
import { moduleUrl } from "@/lib/page-queries";

// The page opens on the first two districts; another pair is read when it is picked.
const FIRST_TWO = INDIA_STATES.flatMap((s) => s.districts.filter((d) => d.active).map((d) => [s.slug, d.slug] as const)).slice(0, 2);
const QUERIES = FIRST_TWO.flatMap(([s, d]) => ["overview", "budget", "weather"].map((m) => ({ url: moduleUrl(m, s, d) })));

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <ScopedMessages scope="compare" locale={locale}>
      <PageData queries={QUERIES}>{children}</PageData>
    </ScopedMessages>
  );
}
