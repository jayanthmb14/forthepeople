/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import PageData from "@/components/providers/PageData";
import { tenderList } from "@/lib/page-queries";
import ApplyGuideClient from "./ApplyGuideClient";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const p = await params;
  return (
    <PageData queries={[tenderList(p.district)]}>
      <ApplyGuideClient params={params} />
    </PageData>
  );
}
