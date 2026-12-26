/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The two closing cards of a topic page that is not made from checked facts:
//
//    TopicWhy   one "why?" answered from the page's own data (see AskWhy)
//    TopicNext  "What next?": one question and one action, before Share
//
// The questions of TopicNext are in "page_next": <topic>.<where to go>.{q,a},
// first choice first. A topic with no words there shows nothing.
"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { AskWhy, NextStep } from "./parts";

const GAP = { marginTop: 24 };

type Place = { locale: string; state: string; district: string };

export function TopicWhy({ locale, state, district, ...ask }: Place & Omit<React.ComponentProps<typeof AskWhy>, "base">) {
  return (
    <div style={GAP}>
      <AskWhy base={`/${locale}/${state}/${district}`} {...ask} />
    </div>
  );
}

export default function TopicNext({ locale, state, district, topic }: Place & { topic: string }) {
  const t = useTranslations("page_next");
  if (!t.has(topic)) return null;
  const words = t.raw(topic) as Record<string, { q: string; a: string }>;
  return (
    <div style={GAP}>
      <NextStep
        base={`/${locale}/${state}/${district}`}
        state={state}
        district={district}
        options={Object.entries(words).map(([to, w]) => ({ topic: to, question: w.q, action: w.a }))}
      />
    </div>
  );
}
