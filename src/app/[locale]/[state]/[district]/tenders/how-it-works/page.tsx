/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import PageData from "@/components/providers/PageData";
import { howTendersWorkUrl } from "@/lib/page-queries";
import HowItWorksClient from "./HowItWorksClient";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  return (
    <PageData queries={[{ url: howTendersWorkUrl }]}>
      <HowItWorksClient params={params} />
    </PageData>
  );
}
