/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// "Mandya right now": the first thing under the name. Up to four tiles, each
// with its picture, what it is, how it stands and the day of that figure;
// a tile opens its topic. The order says what comes first: weather, the dam,
// warnings, a crop price of this week; a district without one of them gets the next topic
// that changes often (cases in court, taps, schools).
"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { WeatherGlyph } from "@/components/district/visuals";
import { TopicIcon } from "@/components/layout/TopicTile";
import { useCropName } from "@/hooks/useCropName";
import { useFreshness } from "@/hooks/useFreshness";
import { useFormat, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { hueClass } from "@/lib/design/hues";
import { PRICE_MAX_DAYS, type DamLine } from "@/lib/overview";
import { ageInDays } from "@/lib/utils/timeAgo";
import { DAY, SKY, useForecastDays, useOverviewQueries, type Place } from "./use-overview";
import s from "./overview.module.css";

const TILES = 4;
/** A look for warnings older than this many days says nothing about now. */
const LOOK_MAX_DAYS = 7;

export interface NowTile {
  slug: string;
  label: string;
  value: string;
  note: string;
  icon?: React.ReactNode;
  /** Another colour than the topic's own: "no warning" is not red. */
  hue?: string;
}

/** "Krishna Raja Sagara (KRS)" → "KRS dam": the short name people use, when the full one gives it. */
export function useDamName() {
  const t = useTranslations("page_overview.now");
  const { locale } = useFormat();
  return (d: Pick<DamLine, "name" | "nameLocal">) => {
    const short = /\(([A-Z]{2,5})\)/.exec(d.name)?.[1];
    if (short) return t("dam", { name: short });
    return locale === "kn" && d.nameLocal ? d.nameLocal : d.name;
  };
}

export function useNowTiles(place: Place): NowTile[] {
  const t = useTranslations("page_overview.now");
  const mt = useModuleText();
  const f = useFormat();
  const crop = useCropName();
  const damName = useDamName();
  const q = useOverviewQueries(place);
  const { w, now, today, tomorrow, dayOf } = useForecastDays(place);
  const fresh = useFreshness(place.state, place.district);
  const { data: dam } = useQuery(apiQuery(q.dam));
  const { data: warnings } = useQuery(apiQuery(q.warnings));
  const { data: prices } = useQuery(apiQuery(q.prices));
  const { data: courts } = useQuery(apiQuery(q.courts));
  const { data: taps } = useQuery(apiQuery(q.taps));
  const { data: schools } = useQuery(apiQuery(q.schools));

  const sky = today ?? tomorrow;
  const looked = fresh.datasets.find((d) => d.key === "alerts")?.lastChecked;
  const recentLook = looked && (!now || (ageInDays(looked, now) ?? Infinity) <= LOOK_MAX_DAYS);
  const day = (iso: string) => f.date(iso, DAY);

  const tiles: (NowTile | false | null | undefined | "")[] = [
    sky && {
      slug: "weather",
      label: mt.label("weather"),
      value: [w.deg(sky.tMax), sky.rainChance !== null ? w.band(sky.rainChance) : sky.kind !== "unknown" && w.kindLabel(sky.kind)].filter(Boolean).join(f.locale === "hi" ? ", " : ". "),
      note: now ? `${dayOf(sky.date)}, ${w.dateShort(sky.date)}` : w.dateShort(sky.date),
      icon: <WeatherGlyph conditions={SKY[sky.kind]} size={36} />,
    },
    dam && { slug: "water", label: damName(dam), value: t(`flow.${dam.flow}`, { pct: f.number(dam.pct) }), note: day(dam.date) },
    warnings !== undefined && recentLook && {
      slug: "alerts",
      label: mt.label("alerts"),
      value: t("warnings", { n: warnings }),
      note: t("looked", { date: day(looked) }),
      hue: warnings === 0 ? "green" : undefined,
    },
    prices?.last && !(now && (ageInDays(prices.date, now) ?? Infinity) > PRICE_MAX_DAYS) && { slug: "crops", label: crop(prices.last.name), value: t("perKg", { price: `₹${f.number(prices.last.per100kg / 100, { minimumFractionDigits: prices.last.per100kg % 100 ? 2 : 0, maximumFractionDigits: 2 })}` }), note: `${prices.last.market}, ${day(prices.date)}` },
    courts && { slug: "courts", label: mt.label("courts"), value: t("courts", { n: courts.waiting, shown: f.number(courts.waiting) }), note: day(courts.date) },
    taps && { slug: "jjm", label: mt.label("jjm"), value: t("taps", { n: f.number(taps.of100) }), note: day(taps.date) },
    schools && { slug: "schools", label: mt.label("schools"), value: t("schools", { n: schools.schools, shown: f.number(schools.schools) }), note: schools.year },
  ];
  return tiles.filter((x): x is NowTile => Boolean(x)).slice(0, TILES);
}

export function RightNow({ tiles, base, name }: { tiles: NowTile[]; base: string; name: string }) {
  const t = useTranslations("page_overview.now");
  if (tiles.length === 0) return null;
  return (
    <section aria-labelledby="right-now" className={s.fit}>
      <h2 id="right-now" className={`ftp-h2 ${s.nowTitle}`}>{t("title", { name })}</h2>
      <ul className={s.now}>
        {tiles.map(({ slug, label, value, note, icon, hue }) => (
          <li key={slug}>
            <Link href={`${base}/${slug}`} className={`ftp-card ftp-card-link ftp-edge-top ${hueClass(hue ?? slug)} ${s.nowTile}`}>
              <span className={s.nowHead}>
                {icon ? <span className={s.nowIcon} aria-hidden>{icon}</span> : <TopicIcon slug={slug} />}
                <ChevronRight size={18} aria-hidden />
              </span>
              <span className={s.small}>{label}</span>
              <span className={s.nowValue}>{value}</span>
              <span className={s.small}>{note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
