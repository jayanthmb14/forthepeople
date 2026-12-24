/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// /feedback — "How do I tell them something is wrong, and what happens then?"
// One form (POST /api/feedback). `?type=wrong_data` picks the kind of message;
// the Contribute page links here with it. Text: "page_feedback". An error
// message written by the API is shown as it comes.
import { useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Chips, ModulePage, PrimaryButton, ToolbarButton } from "@/components/district/ui";
import SiteHeader from "@/components/site/SiteHeader";
import styles from "@/components/site/site.module.css";
import { MESSAGE_MAX, FEEDBACK_TYPES, feedbackType } from "./feedback-types";

const noChange = () => () => {};
const typeInAddress = () => new URLSearchParams(window.location.search).get("type");

export default function FeedbackPage() {
  const t = useTranslations("page_feedback");
  const locale = useLocale();
  const asked = useSyncExternalStore(noChange, typeInAddress, () => null);
  const [chosen, setChosen] = useState<string | null>(null);
  const type = chosen ?? feedbackType(asked);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, subject, message, email: email || undefined, name: name || undefined }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "");
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("errorFailed"));
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <main id="main-content" tabIndex={-1}>
        <ModulePage>
          <div role="status">
            <SiteHeader title={t("thanksTitle")} description={t("thanksBody")}>
              <PrimaryButton href={`/${locale}`}>{t("backHome")}</PrimaryButton>
              <ToolbarButton
                onClick={() => {
                  setSubmitted(false);
                  setSubject("");
                  setMessage("");
                }}
              >
                {t("another")}
              </ToolbarButton>
            </SiteHeader>
          </div>
        </ModulePage>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1}>
      <ModulePage>
        <SiteHeader title={t("title")} description={t("description")} />

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <p aria-hidden className={styles.label}>{t("kindLegend")}</p>
            <Chips
              label={t("kindLegend")}
              items={FEEDBACK_TYPES.map((value) => ({ value, label: t(`type_${value}`) }))}
              value={type}
              onChange={setChosen}
            />
          </div>

          <label className={styles.field}>
            <span className={styles.label}>{t("subject")}</span>
            <input type="text" required maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} className="ftp-input" />
          </label>

          <div className={styles.field}>
            <label htmlFor="fb-message" className={styles.label}>{t("message")}</label>
            <p id="fb-message-hint" className={styles.hint}>{t("messageHint")}</p>
            <textarea
              id="fb-message"
              aria-describedby="fb-message-hint"
              required
              maxLength={MESSAGE_MAX}
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="ftp-input"
            />
          </div>

          <div className={styles.fields}>
            <label className={styles.field}>
              <span className={styles.label}>{t("name")}</span>
              <input type="text" autoComplete="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className="ftp-input" />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>{t("email")}</span>
              <input type="email" autoComplete="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} className="ftp-input" />
            </label>
          </div>

          {error && <p role="alert" className={styles.error}>{error}</p>}

          <div>
            <PrimaryButton type="submit" disabled={submitting}>{submitting ? t("submitting") : t("submit")}</PrimaryButton>
          </div>
        </form>
      </ModulePage>
    </main>
  );
}
