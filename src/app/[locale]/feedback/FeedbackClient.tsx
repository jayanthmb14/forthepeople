/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// /feedback — "How do I tell them something is wrong, and what happens then?"
// One form (POST /api/feedback). `?type=wrong_data` picks the kind of message;
// the Contribute page links here with it. Text: "page_feedback"; why it was
// not sent: "page_site.send".
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bug, CheckCircle2, Database, Flag, Heart, Languages, Lightbulb, MessageCircle, MessageSquare, type LucideIcon } from "lucide-react";
import { Chips, PrimaryButton, ToolbarButton } from "@/components/district/ui";
import SendProblem from "@/components/site/SendProblem";
import SiteHeader from "@/components/site/SiteHeader";
import SitePage from "@/components/site/SitePage";
import styles from "@/components/site/site.module.css";
import { formProblem, type FormProblem } from "@/lib/form-problem";
import { checkEmail } from "@/lib/validators/email";
import { MESSAGE_MAX, FEEDBACK_TYPES, feedbackType } from "./feedback-types";

const TYPE_ICON: Record<(typeof FEEDBACK_TYPES)[number], LucideIcon> = {
  wrong_data: Flag,
  bug: Bug,
  suggestion: Lightbulb,
  data_source: Database,
  translation: Languages,
  praise: Heart,
  other: MessageCircle,
};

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
  const [error, setError] = useState<FormProblem | "email" | null>(null);
  const thanks = useRef<HTMLElement>(null);

  // The thank-you takes the place of the form: the reader was at its end, so
  // go to the top, where the thank-you is.
  useEffect(() => {
    if (!submitted) return;
    window.scrollTo(0, 0);
    thanks.current?.focus({ preventScroll: true });
  }, [submitted]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!checkEmail(email).ok) return setError("email");
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, subject, message, email: email || undefined, name: name || undefined }),
      });
      if (res.ok) setSubmitted(true);
      else setError(formProblem(res.status));
    } catch {
      setError("failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <main id="main-content" tabIndex={-1} ref={thanks} style={{ outline: "none" }}>
        <SitePage hue="teal">
          <div role="status">
            <SiteHeader icon={CheckCircle2} hue="green" title={t("thanksTitle")} description={t("thanksBody")}>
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
        </SitePage>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1}>
      <SitePage hue="teal">
        <SiteHeader icon={MessageSquare} title={t("title")} description={t("description")} />

        <form onSubmit={handleSubmit} className={`ftp-card ${styles.panel} ${styles.form} ${styles.formWide}`}>
          <div className={styles.field}>
            <p aria-hidden className={styles.label}>{t("kindLegend")}</p>
            <Chips
              label={t("kindLegend")}
              items={FEEDBACK_TYPES.map((value) => ({ value, icon: TYPE_ICON[value], label: t(`type_${value}`) }))}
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

          {error && <SendProblem kind={error} />}

          <div>
            <PrimaryButton type="submit" disabled={submitting}>{submitting ? t("submitting") : t("submit")}</PrimaryButton>
          </div>
        </form>
      </SitePage>
    </main>
  );
}
