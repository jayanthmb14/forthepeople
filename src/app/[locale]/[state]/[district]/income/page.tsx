/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Income & banks — what each person would get if all income were shared
// equally, and how much of the money kept in banks here is lent here.
// The figures are picked while the page is built, from the checked facts in
// the repository (src/lib/facts); IncomeView draws them.
import { compareFact, factNumber, factRows, factSource } from "@/lib/facts";
import IncomeView, { type Banks } from "./IncomeView";

const DISTRICT = { id: "income-per-person-district", metric: "per-capita-district-income" };
const STATE = { id: "income-per-person-state", metric: "per-capita-nsdp-current" };
const BANKS = "bank-deposits-and-loans";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;

  // The district beside its state from the same book. Where no book gives the
  // district, the state beside India from the Economic Survey.
  const own = compareFact(DISTRICT.id, DISTRICT.metric, state, district);
  const has = own.here.length > 0;
  const row = factRows(DISTRICT.id, "district", district, DISTRICT.metric)[0];
  const indiaRow = factRows(DISTRICT.id, "india", "india", DISTRICT.metric)[0];
  const yearOf = (asOf?: string) => asOf?.match(/\d{4}-\d{2}/)?.[0] ?? "";
  const year = yearOf(has ? row?.asOf : factSource(STATE.id).asOf);
  // Two different years are not set side by side (Tamil Nadu's book stops a year earlier).
  const sameYear = !has || yearOf(indiaRow?.asOf) === year;
  const income = has ? { ...own, india: sameYear ? own.india : null } : compareFact(STATE.id, STATE.metric, state);

  // Never beside the state's share: the reports count the two in different ways.
  const lentOf100 = factNumber(BANKS, "district", district, "credit-deposit-ratio");
  const [level, slug] = lentOf100 === null ? (["india", "india"] as const) : (["district", district] as const);
  const kept = factRows(BANKS, level, slug, "bank-deposits")[0];
  const banks: Banks = {
    lentOf100,
    kept: factNumber(BANKS, level, slug, "bank-deposits") ?? 0,
    lent: factNumber(BANKS, level, slug, "bank-credit") ?? 0,
  };

  return (
    <IncomeView
      locale={locale}
      state={state}
      district={district}
      income={income}
      year={year}
      banks={banks}
      sources={{ income: factSource(has ? DISTRICT.id : STATE.id, row), india: has && sameYear ? factSource(DISTRICT.id, indiaRow) : null, banks: factSource(BANKS, kept) }}
    />
  );
}
