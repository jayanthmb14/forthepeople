/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Shown on the Governance group page while the Model Code of Conduct is in
 * force or expected. Driven by NEXT_PUBLIC_ELECTION_MODE: "on" | "pending";
 * anything else shows nothing.
 */

import { getTranslations } from "next-intl/server";
import s from "./india.module.css";

export default async function ElectionPeriodNotice({ locale }: { locale: string }) {
  const mode = process.env.NEXT_PUBLIC_ELECTION_MODE;
  if (mode !== "on" && mode !== "pending") return null;
  const t = await getTranslations({ locale, namespace: "page_india-category" });
  return (
    <div role="note" className={`${s.card} ${s.pad} ${s.section}`}>
      <strong>{t(`election.${mode}Title`)}</strong>
      <p className={s.text}>{t(`election.${mode}Body`)}</p>
    </div>
  );
}
