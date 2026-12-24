/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import PageData from "@/components/providers/PageData";
import { tendersUrl } from "@/lib/page-queries";
import TenderClient from "./TenderClient";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string; tenderId: string }> }) {
  const p = await params;
  return (
    <PageData queries={[{ url: tendersUrl(p.district, p.tenderId) }]}>
      <TenderClient params={params} />
    </PageData>
  );
}
