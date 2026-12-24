/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// Why a form on a site page was not sent, in the visitor's language, above
// its Send button. What was typed stays in the form. Text: "page_site.send".
import { useTranslations } from "next-intl";
import type { FormProblem } from "@/lib/form-problem";
import styles from "./site.module.css";

export default function SendProblem({ kind }: { kind: FormProblem | "email" }) {
  const t = useTranslations("page_site.send");
  return (
    <p role="alert" className={styles.error}>
      {t.rich(kind, { mail: (c) => <a href="mailto:support@forthepeople.in" style={{ color: "inherit", textDecoration: "underline" }}>{c}</a> })}
    </p>
  );
}
