/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The words of "Did you know?", written by the server in the reader's
// language, so the browser gets three finished facts and no figures to pick.
import { getTranslations } from "next-intl/server";
import { NUMBER_LOCALE } from "@/i18n/languages";
import { didYouKnow, type KnowFact, type KnowTopic } from "@/lib/facts/did-you-know";

export type KnowPicture =
  | { kind: "thenNow"; then: string; now: string; thenLabel: string; nowLabel: string }
  /** A share of 100, with the line of India on it. */
  | { kind: "share"; value: number; mark: number; markText: string }
  /** What is taken out, with a line where the safe amount ends. */
  | { kind: "limit"; value: number; markText: string }
  | { kind: "count"; n: number; emoji: string };

export interface KnowCard {
  topic: KnowTopic;
  question: string;
  answer: string;
  text: string;
  picture?: KnowPicture;
}

export async function knowCards(locale: string, state: string, district: string, name: string): Promise<KnowCard[]> {
  const [t, places] = await Promise.all([getTranslations({ locale, namespace: "page_know" }), getTranslations({ locale, namespace: "page_places" })]);
  const num = (n: number, digits = 0) => new Intl.NumberFormat(NUMBER_LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  const known = (key: string | null) => (key ? ` ${t("places.known", { place: places(`names.${key}`) })}` : "");

  const write = (x: KnowFact): KnowCard => {
    switch (x.kind) {
      case "hotter":
        return {
          topic: x.topic, question: t("hotter.q", { name }), answer: t("hotter.a", { n: num(x.more, 1) }), text: t("hotter.text"),
          picture: { kind: "thenNow", then: t("degrees", { n: num(x.then, 1) }), now: t("degrees", { n: num(x.now, 1) }), thenLabel: t("hotter.then"), nowLabel: t("hotter.now") },
        };
      case "hotdays":
        return { topic: x.topic, question: t("hotdays.q", { name }), answer: t("hotdays.a", { n: x.days }), text: t("hotdays.text") };
      case "groundwater":
        return {
          topic: x.topic, question: t("groundwater.q", { name }), answer: t(x.taken > 100 ? "groundwater.over" : x.taken >= 90 ? "groundwater.close" : "groundwater.under", { n: num(x.taken) }), text: t("groundwater.text"),
          picture: { kind: "limit", value: x.taken, markText: t("groundwater.mark") },
        };
      case "trees":
        return {
          topic: x.topic, question: t("trees.q", { name }), answer: t("trees.a", { n: num(x.of100) }), text: t("trees.text"),
          picture: { kind: "share", value: x.of100, mark: x.india, markText: t("mark", { n: num(x.india) }) },
        };
      case "treesTwo":
        return { topic: x.topic, question: t("treesTwo.q", { name }), answer: t(x.suburbs > x.city ? "treesTwo.suburbs" : "treesTwo.city"), text: t("treesTwo.text", { city: num(x.city), suburbs: num(x.suburbs) }) };
      case "places":
        return { topic: x.topic, question: t("places.q", { name }), answer: t("places.a", { n: x.count }), text: t("places.text") + known(x.place), picture: { kind: "count", n: x.count, emoji: "🏰" } };
      case "placesTwo":
        return { topic: x.topic, question: t("places.q", { name }), answer: t("places.two", { city: num(x.city), suburbs: num(x.suburbs) }), text: t("places.text") + known(x.place) };
      case "children":
        return {
          topic: x.topic, question: t("children.q", { name }), answer: t("children.a", { n: num(x.of100) }), text: t("children.text"),
          picture: { kind: "share", value: x.of100, mark: x.india, markText: t("mark", { n: num(x.india) }) },
        };
    }
  };
  return didYouKnow(state, district).map(write);
}
