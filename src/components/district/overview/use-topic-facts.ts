/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One short figure for as many topics as the overview holds data for. A
// topic without one is left out: its card then shows a question. Only what
// needs no date to be true is said here: a price or a count of warnings from
// an older day stays in "right now", which names the day.
"use client";

import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { useMoney } from "@/components/money/useMoney";
import { useCropName } from "@/hooks/useCropName";
import { useFormat } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { pickNextExam } from "@/lib/next-exam";
import { isPastFiscalYear } from "../shell/fiscal";
import { useDamName } from "./RightNow";
import { useCensusText, useForecastDays, useOverviewQueries, type Place } from "./use-overview";

/** From the checked facts (src/lib/facts), picked by the server; null where the source counts the district in parts. */
export interface LandFacts {
  /** Water taken out for every 100 parts that may safely be taken in a year. */
  groundwater: number | null;
  /** Per cent of the land under forest cover. */
  forest: number | null;
  /** Old places on the national list. */
  monuments: number | null;
}

export function useTopicFacts(place: Place, land: LandFacts): Record<string, string | undefined> {
  const t = useTranslations("page_overview.topics.fact");
  const f = useFormat();
  const crop = useCropName();
  const money = useMoney();
  const damName = useDamName();
  const { short } = useCensusText();
  const q = useOverviewQueries(place);
  const { w, now, today } = useForecastDays(place);
  const { data: dam } = useQuery(apiQuery(q.dam));
  const { data: warnings } = useQuery(apiQuery(q.warnings));
  const { data: prices } = useQuery(apiQuery(q.prices));
  const { data: courts } = useQuery(apiQuery(q.courts));
  const { data: taps } = useQuery(apiQuery(q.taps));
  const { data: schools } = useQuery(apiQuery(q.schools));
  const { data: projects } = useQuery(apiQuery(q.projects));
  const { data: exams } = useQuery(apiQuery(q.exams));
  const { data: tenders } = useQuery(apiQuery(q.tenders));
  const { data: glance } = useQuery(apiQuery(q.glance));

  const exam = pickNextExam(exams ?? undefined, now || undefined);
  const top = prices?.crops[0];
  const works = projects ? Object.values(projects.counts).reduce((a, b) => a + b, 0) : 0;
  const budget = glance?.budget;
  const election = glance?.election;
  const soon = { day: "numeric", month: "short" } as const;

  return {
    weather: today ? t("weather", { temp: w.deg(today.tMax) }) : undefined,
    alerts: warnings ? t("alerts", { n: warnings }) : undefined,
    water: dam ? t("water", { dam: damName(dam), pct: f.number(dam.pct) }) : undefined,
    crops: top ? t("crops", { crop: crop(top.name), price: `₹${f.number(top.perKg, { maximumFractionDigits: 2 })}` }) : undefined,
    courts: courts ? t("courts", { n: courts.waiting, shown: f.number(courts.waiting) }) : undefined,
    jjm: taps ? t("taps", { n: f.number(taps.of100) }) : undefined,
    schools: schools ? t("schools", { n: schools.schools, shown: f.number(schools.schools) }) : undefined,
    infrastructure: projects ? (projects.counts.building > 0 ? t("building", { n: projects.counts.building }) : t("projects", { n: works })) : undefined,
    exams: exam ? t(exam.kind === "exam" ? "exam" : "apply", { date: f.date(exam.date, soon) }) : undefined,
    tenders: tenders ? t("tenders", { n: tenders.open }) : undefined,
    population: glance?.population ? t("people", { n: short(glance.population.value) }) : undefined,
    elections: election ? t("election", { date: f.date(election.date, { year: "numeric" }) }) : undefined,
    finance: budget && !isPastFiscalYear(budget.fiscalYear, now || Date.parse(glance.checkedAt)) ? t("budget", { amount: money.short(budget.allocated, 0), fy: budget.fiscalYear }) : undefined,
    groundwater: land.groundwater !== null ? t("groundwater", { n: f.number(Math.round(land.groundwater)) }) : undefined,
    trees: land.forest !== null ? t("forest", { n: f.number(Math.round(land.forest)) }) : undefined,
    places: land.monuments ? t("monuments", { n: land.monuments }) : undefined,
  };
}
