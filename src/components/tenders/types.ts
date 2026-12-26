/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Shape of GET /api/tenders/<district>/<id>, used by the tender page. Money
// (BigInt) arrives as strings. The list row is TenderRowData in
// src/lib/page-queries.ts.

export type TimelineEvent = {
  at: string;
  type: string;
  label: string;
  status: "past" | "current" | "future";
};

export type TenderDetail = {
  tender: {
    id: string;
    sourcePortal: string;
    sourceUrl: string;
    title: string;
    description: string | null;
    authority: { name: string; shortCode: string; authorityType: string; websiteUrl: string | null };
    category: { name: string; slug: string } | null;
    estimatedValueInr: string | null;
    tenderFeeInr: string | null;
    emdAmountInr: string | null;
    publishedAt: string;
    bidSubmissionEnd: string;
    preBidMeetingAt: string | null;
    status: string;
    locationDistrict: string;
    locationTaluk: string | null;
    mseReserved: boolean;
    startupExempt: boolean;
    lastCheckedAt?: string | null;
    eligibility: {
      minAnnualTurnoverInr?: number | null;
      yearsRequired?: number | null;
      similarWorkExp?: string | null;
      registrationTypes?: string[];
      locationRestrictions?: string | null;
    } | null;
    corrigenda: Array<{ id: string; sequenceNo: number; issuedAt: string; changeType: string; summaryPlain: string | null }>;
    awards: Array<{ id: string; winnerName: string; awardedAmountInr: string; priceHitRatePct: number | null; awardedAt: string }>;
    documents: Array<{ id: string; docType: string; displayName: string; sourceUrl: string }>;
    redFlags: Array<{ flagType: string; factualStatement: string; referenceRule: string | null }>;
    aiSummary: {
      plainEnglishSummary: string;
      generatedAt: string;
      aiModel: string;
      plainBullets: { what?: string; whoCanApply?: string; deadline?: string } | null;
    } | null;
  };
  timeline: TimelineEvent[];
};
