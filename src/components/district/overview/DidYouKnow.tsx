/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One surprising local fact as a question with its answer, a small picture
// and the way to its topic. The button shows the next of the three. The page
// is always written with the first one, so page and browser agree.
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Shuffle } from "lucide-react";
import { PictureCard, ToolbarButton } from "@/components/district/ui";
import type { KnowCard, KnowPicture } from "./know-text";
import s from "./know.module.css";

export default function DidYouKnow({ cards, base }: { cards: KnowCard[]; base: string }) {
  const t = useTranslations("page_overview.know");
  const [at, setAt] = useState(0);
  const card = cards[at];
  if (!card) return null;
  return (
    <PictureCard topic={card.topic} title={t("title")} href={`${base}/${card.topic}`} more={t("more")}>
      <div className={s.body} aria-live="polite">
        <h3 className={s.question}>{card.question}</h3>
        <p className={s.answer}>{card.answer}</p>
        {card.picture && <Picture {...card.picture} />}
        <p className={s.text}>{card.text}</p>
      </div>
      {cards.length > 1 && (
        <div className={s.foot}>
          <ToolbarButton icon={Shuffle} onClick={() => setAt((at + 1) % cards.length)}>{t("next")}</ToolbarButton>
          <span className={s.step}>{t("step", { n: at + 1, total: cards.length })}</span>
        </div>
      )}
    </PictureCard>
  );
}

function Picture(p: KnowPicture) {
  if (p.kind === "thenNow")
    return (
      <p className={s.thenNow}>
        <span><b className="ftp-num">{p.then}</b> {p.thenLabel}</span>
        <ArrowRight size={20} aria-hidden />
        <span data-now=""><b className="ftp-num">{p.now}</b> {p.nowLabel}</span>
      </p>
    );
  if (p.kind === "count") return <p aria-hidden className={`ftp-emoji ${s.count}`}>{Array.from({ length: p.n }, (_, i) => <span key={i}>{p.emoji}</span>)}</p>;
  const limit = p.kind === "limit" ? 100 : p.mark;
  const span = p.kind === "limit" ? Math.max(125, p.value * 1.04) : Math.max(50, p.value * 1.1, limit * 1.1);
  const pos = (n: number) => `${(n / span) * 100}%`;
  return (
    <div className={s.barBox}>
      <span aria-hidden className={s.track}>
        <span className={s.fill} style={{ width: pos(p.kind === "limit" ? Math.min(100, p.value) : p.value) }} />
        {p.kind === "limit" && p.value > 100 && <span className={s.over} style={{ insetInlineStart: pos(100), width: pos(p.value - 100) }} />}
        <span className={s.mark} style={{ insetInlineStart: pos(limit) }} />
      </span>
      <span className={s.markText}>{p.markText}</span>
    </div>
  );
}
