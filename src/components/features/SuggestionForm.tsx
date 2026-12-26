/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// SuggestionForm — "Share your idea" on /features (POST /api/suggestions).
// Rules: a real name (validator), a 5 to 120 character title and 20 to 2,000
// characters of detail. The category sent to the API stays English; only its
// label is translated. Text: "page_features"; why it was not sent:
// "page_site.send".
import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { PrimaryButton } from "@/components/district/ui";
import { nameErrorText } from "@/components/site/name-error";
import SendProblem from "@/components/site/SendProblem";
import styles from "@/components/site/site.module.css";
import { formProblem, type FormProblem } from "@/lib/form-problem";
import { validateContributorName } from "@/lib/validators/contributor-name";
import { checkEmail } from "@/lib/validators/email";

const CATEGORIES = ["Feature", "Bug", "Data", "UX", "Other"] as const;

export default function SuggestionForm() {
  const t = useTranslations("page_features");
  const ts = useTranslations("page_site");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState<string>("Feature");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<FormProblem | "email" | null>(null);
  const [success, setSuccess] = useState(false);
  const errorId = useId();

  const nameCheck = validateContributorName(name);
  const nameError = name.length > 0 && !nameCheck.ok ? nameErrorText(ts, nameCheck.reason) : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nameCheck.ok) return;
    if (!checkEmail(email).ok) return setError("email");
    setSubmitting(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email: email || undefined, category, title, body }),
      });
      if (!res.ok) return setError(formProblem(res.status));
      setSuccess(true);
      setName("");
      setEmail("");
      setTitle("");
      setBody("");
      setCategory("Feature");
    } catch {
      setError("failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <label className={styles.field}>
        <span className={styles.label}>{t("sf_title")}</span>
        <input type="text" required minLength={5} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className="ftp-input" />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>{t("sf_details")}</span>
        <textarea required minLength={20} maxLength={2000} rows={5} value={body} onChange={(e) => setBody(e.target.value)} className="ftp-input" />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>{t("sf_category")}</span>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="ftp-input">
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{t(`sf_cat_${c}`)}</option>
          ))}
        </select>
      </label>

      <div className={styles.fields}>
        <label className={styles.field}>
          <span className={styles.label}>{t("sf_name")}</span>
          <input
            type="text"
            required
            maxLength={40}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? errorId : undefined}
            className="ftp-input"
          />
          {nameError && <span id={errorId} className={styles.error}>{nameError}</span>}
        </label>
        <label className={styles.field}>
          <span className={styles.label}>{t("sf_email")}</span>
          <input type="email" maxLength={120} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="ftp-input" />
        </label>
      </div>

      {error && <SendProblem kind={error} />}
      {success && <p role="status" className="ftp-title">{t("sf_thanks")}</p>}

      <div>
        <PrimaryButton type="submit" disabled={submitting}>{submitting ? t("sf_submitting") : t("sf_submit")}</PrimaryButton>
      </div>
    </form>
  );
}
