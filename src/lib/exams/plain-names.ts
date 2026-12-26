/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Two readings of an exam's published title (pure; tests/exam-names.test.ts):
//
//   isServingStaffOnly  a "Limited Departmental" exam is only for people who
//                       already hold a government post (SSC notice of
//                       17.11.2026, para 30: "Any regularly appointed
//                       Stenographer Grade 'D' of the … Service"). It is never
//                       counted as open to the public.
//   plainExamKey        the key of a short everyday name in page_exams →
//                       names.*, shown above the published title. A title we
//                       do not know keeps its own words.

type Named = { title: string; shortName?: string | null };

const textOf = (e: Named) => `${e.title} ${e.shortName ?? ""}`;

/** True for an exam that only serving government staff can take. */
export function isServingStaffOnly(e: Named): boolean {
  return /\blimited\s+departmental\b|\bdepartmental\s+(competitive\s+)?exam|\bLDCE\b|\bfor government officials\b/i.test(textOf(e));
}

// First match wins, so the narrower title stands before the wider one.
const NAMES: ReadonlyArray<readonly [key: string, re: RegExp]> = [
  ["ssc-steno-staff", /stenographers.*limited departmental/i],
  ["ssc-chsl", /combined higher secondary/i],
  ["ssc-cpo", /sub-inspector in delhi police/i],
  ["ugc-net", /\bUGC-NET\b/i],
  ["kpsc-kas", /gazetted probationers/i],
  ["kpsc-audit", /audit & accounts department/i],
  ["gp-secretary", /panchayat secretary/i],
  ["tnpsc-1", /\(Group-I Services\)|TNPSC Group I 20/i],
  ["tnpsc-2", /Group-II and IIA/i],
  ["tnpsc-4", /Group-IV Services/i],
  ["tnpsc-tech", /combined technical services.*diploma/i],
  ["tnpsc-interview", /combined technical services.*interview/i],
  ["dsssb-06", /DSSSB Advertisement 06\/2026/i],
  ["ibps-po", /IBPS PO\b/i],
  ["ibps-clerk", /IBPS Clerk/i],
  ["ibps-rrb", /IBPS RRB/i],
  ["ibps-so", /IBPS SO\b/i],
  ["rbi-b", /RBI Grade B/i],
  ["sbi-po", /SBI PO\b/i],
  ["sbi-clerk", /SBI Clerk/i],
  ["rrb-alp", /RRB ALP/i],
  ["rrb-d", /RRB Group D/i],
  ["rrb-je", /RRB Junior Engineer/i],
  ["rrb-ntpc", /RRB NTPC/i],
  ["upsc-cds", /combined defence services/i],
  ["upsc-nda", /UPSC NDA/i],
  ["mpsc-state", /rajyaseva|MPSC State Services|Maharashtra Public Service Commission State Services/i],
  ["talathi", /talathi/i],
  ["tet", /teacher eligibility test/i],
  ["neet-ug", /\bNEET UG\b/i],
  ["wbjee", /West Bengal Joint Entrance/i],
  ["wbcs", /WBPSC Civil Service/i],
];

export function plainExamKey(e: Named): string | null {
  const text = textOf(e);
  return NAMES.find(([, re]) => re.test(text))?.[0] ?? null;
}

export const PLAIN_EXAM_KEYS: readonly string[] = NAMES.map(([k]) => k);
