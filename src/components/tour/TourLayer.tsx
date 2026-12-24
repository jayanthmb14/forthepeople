/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The step-by-step tour (loaded by TourMount when it is asked for). The page
// is dimmed except the step's element; a small card sits next to it, docked
// at the bottom (or top) on phones.
//
// "Skip tour", the close button and Escape end it; arrow keys go back and
// next. Clicking the dimmed page does nothing. Focus moves into the card,
// stays there while the tour runs (the page behind is `inert`) and goes back
// to where it was afterwards. Nothing is stored.
"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { X } from "lucide-react";
import { markTourActive } from "@/lib/tour/coordination";
import { PHONE_MAX_WIDTH, placeCard, scrollDelta, spotlightRect, type CardPosition, type Rect } from "@/lib/tour/placement";
import type { TourKind, TourStep } from "@/lib/tour/steps";
import { findTarget, isPinned, prefersReducedMotion, stepsOnPage, stickyTop } from "./dom";
import s from "./tour.module.css";

export default function TourLayer({ kind, onEnd }: { kind: TourKind; onEnd: () => void }) {
  const locale = useLocale();

  useEffect(() => {
    markTourActive(true);
    return () => markTourActive(false);
  }, []);

  // Outside the page's root, so the page can be made inert under the tour.
  return createPortal(
    <div lang={locale} className={s.layer}>
      <TourSteps kind={kind} onEnd={onEnd} />
    </div>,
    document.body,
  );
}

interface Layout {
  spot: Rect | null;
  card: CardPosition | null;
}

const FOCUSABLE = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

function TourSteps({ kind, onEnd }: { kind: TourKind; onEnd: () => void }) {
  const t = useTranslations("page_tour");
  const uid = useId();
  const ids = { title: `${uid}-t`, body: `${uid}-b`, keys: `${uid}-k` };
  // The steps whose element is on this page, fixed when the tour starts.
  const [steps] = useState<TourStep[]>(() => stepsOnPage(kind));
  // Read before the card takes the focus, which goes back here at the end.
  const [before] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));
  const [index, setIndex] = useState(0);
  const [layout, setLayout] = useState<Layout>({ spot: null, card: null });
  const cardRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const targetRef = useRef<HTMLElement | null>(null);

  const step = steps[index] as TourStep | undefined;
  const last = index === steps.length - 1;

  // The nearest step in that direction whose element is still on the page
  // (a section can go away while the tour runs); -1 when there is none.
  const seek = useCallback(
    (from: number, dir: 1 | -1) => {
      for (let i = from + dir; i >= 0 && i < steps.length; i += dir) if (findTarget(steps[i].target)) return i;
      return -1;
    },
    [steps],
  );
  const next = useCallback(() => {
    const i = seek(index, 1);
    if (i < 0) onEnd();
    else setIndex(i);
  }, [seek, index, onEnd]);
  const back = useCallback(() => {
    const i = seek(index, -1);
    if (i >= 0) setIndex(i);
  }, [seek, index]);

  // Nothing to show (the page changed under us): end quietly.
  useEffect(() => {
    if (steps.length === 0) onEnd();
  }, [steps.length, onEnd]);

  // Where the spotlight and the card go, from the target's current box.
  const measure = useCallback(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const el = targetRef.current;
    const box = el && el.isConnected ? el.getBoundingClientRect() : null;
    const spot = box ? spotlightRect({ top: box.top, left: box.left, width: box.width, height: box.height }, { width: vw, height: vh }) : null;
    const card = cardRef.current;
    const size = card ? { width: card.offsetWidth, height: card.offsetHeight } : { width: 0, height: 0 };
    setLayout({ spot, card: card ? placeCard(spot, size, { width: vw, height: vh }) : null });
  }, []);

  // Each step: find the element, bring it into view, focus the card.
  useLayoutEffect(() => {
    if (!step) return;
    const el = findTarget(step.target);
    targetRef.current = el;
    // (If it went away since the tour started, the card docks and the
    // page is dimmed; Next / Back skip steps that are gone.)
    if (el && !isPinned(el)) {
      const box = el.getBoundingClientRect();
      const phone = window.innerWidth <= PHONE_MAX_WIDTH;
      const bottomReserve = phone ? (cardRef.current?.offsetHeight ?? 200) + 24 : 0;
      const by = scrollDelta({ top: box.top, left: box.left, width: box.width, height: box.height }, window.innerHeight, stickyTop(), bottomReserve);
      if (by !== 0) window.scrollBy({ top: by, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
    measure();
    titleRef.current?.focus({ preventScroll: true });
  }, [step, measure]);

  // Follow the element while the page scrolls, resizes or reflows.
  useEffect(() => {
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", schedule);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    if (targetRef.current) ro?.observe(targetRef.current);
    if (cardRef.current) ro?.observe(cardRef.current);
    // A smooth scroll can end between events: one late check.
    const late = window.setTimeout(schedule, 700);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      ro?.disconnect();
      window.clearTimeout(late);
    };
  }, [index, measure]);

  // Modal while it runs: the page behind is inert; focus comes back after.
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".ftp-locale-root");
    const wasInert = root?.hasAttribute("inert") ?? false;
    root?.setAttribute("inert", "");
    return () => {
      if (root && !wasInert) root.removeAttribute("inert");
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, [before]);

  // Keys: Escape = skip, arrows = back / next, Tab stays in the card.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onEnd();
        return;
      }
      const rtl = document.documentElement.dir === "rtl";
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const forward = (e.key === "ArrowRight") !== rtl;
        if (forward) next();
        else back();
        return;
      }
      if (e.key !== "Tab" || !cardRef.current) return;
      const items = Array.from(cardRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const lastItem = items[items.length - 1];
      const active = document.activeElement;
      if (!cardRef.current.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && (active === first || active === titleRef.current)) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && active === lastItem) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onEnd, next, back]);

  if (!step) return null;
  const { spot, card } = layout;

  return (
    <>
      {/* Catches every click on the dimmed page and does nothing with it. */}
      <div className={s.blocker} aria-hidden onClick={(e) => e.preventDefault()} />
      {spot ? (
        <div className={s.spot} aria-hidden style={{ top: spot.top, left: spot.left, width: spot.width, height: spot.height }} />
      ) : (
        <div className={s.dim} aria-hidden />
      )}

      <div
        ref={cardRef}
        className={s.card}
        role="dialog"
        aria-modal="true"
        aria-labelledby={ids.title}
        aria-describedby={`${ids.body} ${ids.keys}`}
        data-placement={card?.placement}
        style={
          card
            ? { top: card.top, left: card.left, width: card.width }
            : { top: 0, left: 0, opacity: 0 } // not visibility: a hidden title cannot take the focus
        }
      >
        <div className={s.cardHead}>
          <span className={s.count}>{t("card.step", { n: index + 1, total: steps.length })}</span>
          <span className={s.dots} aria-hidden>
            {steps.map((x, i) => (
              <span key={x.id} className={s.dot} data-state={i === index ? "now" : i < index ? "done" : undefined} />
            ))}
          </span>
          <button type="button" className={s.x} onClick={onEnd} aria-label={t("card.close")}>
            <X size={18} aria-hidden />
          </button>
        </div>

        <div key={step.id} className={s.cardBody}>
          <h2 id={ids.title} ref={titleRef} tabIndex={-1} className={s.cardTitle}>
            {t(`${kind}.${step.id}.title`)}
          </h2>
          <p id={ids.body} className={s.cardText}>
            {t(`${kind}.${step.id}.body`)}
          </p>
        </div>
        <p id={ids.keys} className="sr-only">
          {t("card.keys")}
        </p>

        <div className={s.cardFoot}>
          <button type="button" className={s.skip} onClick={onEnd}>
            {t("card.skip")}
          </button>
          <span className={s.nav}>
            {index > 0 && (
              <button type="button" className={s.quiet} onClick={back}>
                {t("card.back")}
              </button>
            )}
            <button type="button" className={s.primary} onClick={next}>
              {last ? t("card.done") : t("card.next")}
            </button>
          </span>
        </div>
      </div>
    </>
  );
}
