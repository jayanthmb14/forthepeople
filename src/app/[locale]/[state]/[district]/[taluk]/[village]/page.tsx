/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Villages have no page: the stored ones have no source (SHOW_VILLAGES in
// data-filters.ts). An old link opens the village's taluk.
import { redirect } from "next/navigation";

export default async function VillagePage({ params }: { params: Promise<{ locale: string; state: string; district: string; taluk: string }> }) {
  const { locale, state, district, taluk } = await params;
  redirect(`/${locale}/${state}/${district}/${taluk}`);
}
