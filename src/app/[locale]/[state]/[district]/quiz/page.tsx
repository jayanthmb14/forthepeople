/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// What do you know about this district? — five questions, the same in every
// language. They are made here, while the page is built, from the checked
// facts in the repository (src/lib/facts/quiz.ts), with the names that the
// "places" and "made-here" pages use; QuizView asks them.
import { getTranslations } from "next-intl/server";
import { districtNameIn } from "@/i18n/place-name";
import { INDIA_STATES } from "@/lib/constants/districts";
import { quizQuestions } from "@/lib/facts/quiz";
import QuizView, { type Question } from "./QuizView";

function nameOf(locale: string, slug: string): string {
  for (const st of INDIA_STATES) {
    const d = st.districts.find((x) => x.slug === slug);
    if (d) return districtNameIn(locale, { slug, stateSlug: st.slug, name: d.name });
  }
  return slug;
}

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  const places = await getTranslations({ locale, namespace: "page_places" });
  const made = await getTranslations({ locale, namespace: "page_made-here" });
  const questions: Question[] = quizQuestions(state, district).map((q) => {
    const base = { topic: q.topic, source: q.source, when: q.when, right: q.right };
    switch (q.kind) {
      case "place":
        return { ...base, kind: q.kind, at: places(`localities.${q.at}`), options: q.options.map((o) => ({ text: places(`names.${o.key}`), place: o.kind, from: nameOf(locale, o.district) })) };
      case "product":
        return { ...base, kind: q.kind, options: q.options.map((o) => ({ text: made(`name.${o.key}`), product: o.key, from: nameOf(locale, o.district) })) };
      case "climate":
        return { ...base, kind: q.kind, then: q.then, now: q.now, options: q.options.map((way) => ({ way })) };
      case "hotdays":
        return { ...base, kind: q.kind, options: q.options.map((n) => ({ n })) };
      default:
        return { ...base, kind: q.kind, area: q.area, india: q.india, options: q.options.map((n) => ({ n })) };
    }
  });
  return <QuizView locale={locale} state={state} district={district} questions={questions} />;
}
