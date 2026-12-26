/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// "Report a problem with this page": a plain link-like button at the end of
// every page, just above the footer (src/app/[locale]/layout.tsx; on a district
// page in the last row, ShellSlots.tsx).
//
// It opens a short form that already knows the page: its title, its
// address and, on a district page, the state, district and topic (or the
// taluk). The visitor picks what kind of problem, writes what is wrong and,
// if they want a reply, an email. It posts to /api/feedback. Not shown on
// admin pages.
"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { CheckCircle2, Flag, X } from "lucide-react";
import { getDistrict, getState } from "@/lib/constants/districts";
import { getModule } from "@/lib/constants/sidebar-modules";
import { formProblem } from "@/lib/form-problem";
import { checkEmail } from "@/lib/validators/email";
import s from "./ReportButton.module.css";

type Kind = "wrong_data" | "bug" | "other";
type Phase = "idle" | "sending" | "done" | "failed" | "busy" | "off" | "badEmail";

const KINDS: readonly Kind[] = ["wrong_data", "bug", "other"];
/** English names for the admin inbox (the visitor's words stay as written). */
const KIND_EN: Record<Kind, string> = { wrong_data: "Wrong or old data", bug: "Something does not work", other: "Other" };

/** Where the report is from: district page context, or the site section. */
export function reportContext(pathname: string): {
  module?: string;
  stateSlug?: string;
  districtSlug?: string;
  /** Set on a taluk page (/en/karnataka/mandya/maddur). */
  talukSlug?: string;
} {
  const parts = pathname.split("/").filter(Boolean); // [locale, …]
  const st = parts[1] ? getState(parts[1]) : undefined;
  const dist = st && parts[2] ? getDistrict(st.slug, parts[2]) : undefined;
  if (st && dist) {
    const mod = parts[3] ? getModule(parts[3]) : undefined;
    const taluk = parts[3] && !mod ? dist.taluks.find((x) => x.slug === parts[3]) : undefined;
    return {
      stateSlug: st.slug,
      districtSlug: dist.slug,
      module: parts[3] ? mod?.slug : "overview",
      talukSlug: taluk?.slug,
    };
  }
  if (parts[1] === "india") return { module: parts[2] ? `india:${parts[2]}` : "india" };
  return { module: parts[1] ?? "home" };
}

/** `inline`: the link alone, for a row that already stands at the end of a page. */
export default function ReportButton({ inline }: { inline?: boolean } = {}) {
  const t = useTranslations("header.report");
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("wrong_data");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [tooShort, setTooShort] = useState(false);
  // Read from the browser when the form opens (title and ?query included).
  const [pageTitle, setPageTitle] = useState("");
  const [page, setPage] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const uid = useId();

  const close = useCallback(() => {
    setOpen(false);
    trigger.current?.focus();
  }, []);

  // While open: lock the page scroll, Escape closes, Tab stays inside.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = window.setTimeout(() => textRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !card.current) return;
      const f = Array.from(
        card.current.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), textarea, a[href]"),
      ).filter((el) => el.offsetParent !== null);
      if (f.length === 0) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(id);
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  if (pathname.split("/")[2] === "admin") return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 5) {
      setTooShort(true);
      textRef.current?.focus();
      return;
    }
    setTooShort(false);
    if (!checkEmail(email).ok) {
      setPhase("badEmail");
      emailRef.current?.focus();
      return;
    }
    setPhase("sending");
    const ctx = reportContext(pathname);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: kind,
          // The admin inbox is in English: the dashboard's English name and
          // the district slug, or the page address.
          subject: `Report (${KIND_EN[kind]}): ${
            ctx.districtSlug
              ? `${
                  (ctx.module && getModule(ctx.module)?.label) ||
                  (ctx.talukSlug ? `Taluk page ${ctx.talukSlug}` : "District page")
                } (${ctx.districtSlug})`
              : pathname
          }`.slice(0, 200),
          message: message.trim().slice(0, 2000),
          email: email.trim() || undefined,
          module: ctx.module,
          districtSlug: ctx.districtSlug,
          stateSlug: ctx.stateSlug,
          page: (page || pathname).slice(0, 500),
        }),
      });
      const problem = formProblem(res.status);
      setPhase(res.ok ? "done" : problem === "limit" ? "busy" : problem === "off" ? "off" : "failed");
    } catch {
      setPhase("failed");
    }
  }

  const ids = { title: `${uid}-t`, what: `${uid}-w`, hint: `${uid}-h`, email: `${uid}-e`, kind: `${uid}-k` };

  return (
    <div className={inline ? undefined : s.end}>
      <button
        ref={trigger}
        type="button"
        className={s.open}
        data-tour="report"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          // A fresh form after a report was sent.
          if (phase === "done") {
            setMessage("");
            setEmail("");
            setKind("wrong_data");
          }
          if (phase !== "sending") setPhase("idle");
          setPageTitle(document.title.split(" | ")[0]?.trim() ?? "");
          setPage(`${window.location.pathname}${window.location.search}`);
          setOpen(true);
        }}
      >
        <Flag size={16} aria-hidden />
        {t("button")}
      </button>

      {open &&
        createPortal(
          <div className={s.backdrop} onClick={close}>
            <div
              ref={card}
              className={s.card}
              role="dialog"
              aria-modal="true"
              aria-labelledby={ids.title}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={s.head}>
                <h2 id={ids.title} className={s.title}>
                  {t("title")}
                </h2>
                <button type="button" className={s.x} onClick={close} aria-label={t("close")}>
                  <X size={18} aria-hidden />
                </button>
              </div>

              {phase === "done" ? (
                <div className={s.done} role="status">
                  <CheckCircle2 size={22} aria-hidden />
                  <p>{t("thanks")}</p>
                  <button type="button" className={s.btn} data-primary="true" onClick={close}>
                    {t("close")}
                  </button>
                </div>
              ) : (
                <form onSubmit={submit} noValidate>
                  <p className={s.intro}>{t("intro")}</p>
                  <p className={s.about}>
                    <span className={s.aboutLabel}>{t("aboutLabel")}</span>
                    <span className={s.aboutPage}>{pageTitle || pathname}</span>
                    <span className={s.aboutUrl} dir="ltr">
                      {page || pathname}
                    </span>
                  </p>

                  <fieldset className={s.kinds}>
                    <legend className={s.label}>{t("kind")}</legend>
                    <div className={s.kindRow}>
                      {KINDS.map((k) => (
                        <label key={k} className={s.kind} data-on={kind === k ? "true" : undefined}>
                          <input type="radio" name={ids.kind} value={k} checked={kind === k} onChange={() => setKind(k)} className={s.radio} />
                          {t(`kinds.${k}`)}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <label htmlFor={ids.what} className={s.label}>
                    {t("what")}
                  </label>
                  <textarea
                    id={ids.what}
                    ref={textRef}
                    className={s.field}
                    rows={4}
                    maxLength={2000}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    aria-describedby={ids.hint}
                    aria-invalid={tooShort || undefined}
                  />
                  <p id={ids.hint} className={s.hint} data-error={tooShort ? "true" : undefined}>
                    {tooShort ? t("tooShort") : t("whatHint")}
                  </p>

                  <label htmlFor={ids.email} className={s.label}>
                    {t("email")}
                  </label>
                  <input
                    id={ids.email}
                    ref={emailRef}
                    aria-invalid={phase === "badEmail" || undefined}
                    type="email"
                    className={s.field}
                    maxLength={200}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />

                  <p className={s.privacy}>{t("privacy")}</p>

                  {(phase === "failed" || phase === "busy" || phase === "off" || phase === "badEmail") && (
                    <p className={s.hint} data-error="true" role="alert">
                      {t(phase)}
                    </p>
                  )}

                  <div className={s.actions}>
                    <button type="button" className={s.btn} onClick={close}>
                      {t("cancel")}
                    </button>
                    <button type="submit" className={s.btn} data-primary="true" disabled={phase === "sending"}>
                      {phase === "sending" ? t("sending") : t("send")}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
