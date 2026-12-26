/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// How is my district doing? — a few measures beside the state and India.
// The figures and verdicts are made here, while the page is built, from the
// checked facts in the repository (src/lib/facts); ScorecardView draws them.
import { scoreSheets, scoreSources } from "@/lib/facts/scorecard";
import ScorecardView from "./ScorecardView";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  const sheets = scoreSheets(state, district);
  return <ScorecardView locale={locale} state={state} district={district} sheets={sheets} sources={scoreSources(sheets, district)} />;
}
