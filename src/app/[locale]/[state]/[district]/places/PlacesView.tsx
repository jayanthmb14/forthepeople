/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The named monuments as cards with a drawing of what they are, how many the
// district, the state and India have, and what the list leaves out. Words:
// page_places (names and localities too); common ones in page_facts.
"use client";

import { useTranslations } from "next-intl";
import { Castle, ExternalLink, Info, ListOrdered, MapPin } from "lucide-react";
import { ModulePage, PageHeader, PictureCard, SimpleWords, useShowAll } from "@/components/district/ui";
import { AskWhy, FactNotes, FactPair, FactStack, NextStep, useAreaName } from "@/components/facts/parts";
import { PageActions } from "@/components/district/page-kit";
import { useFormat, usePlaceText } from "@/i18n/client";
import type { AreaKey, FactSource } from "@/lib/facts";
import type { OldPlace } from "@/lib/facts/monuments";
import PlaceIcon from "./PlaceIcon";
import s from "./places.module.css";

export interface PlaceGroup {
  area: AreaKey | null;
  /** All entries of the list, not only those named here. */
  total: number;
  places: OldPlace[];
}

const FIRST_SHOWN = 8;

function PlaceCards({ places }: { places: OldPlace[] }) {
  const t = useTranslations("page_places");
  // "Lucknow" eight times says nothing: places are named only where they differ.
  const many = new Set(places.map((p) => p.at)).size > 1;
  // Nor does "Red Fort" under "Red Fort (Lal Qila)".
  const say = (p: OldPlace) => many && !t(`names.${p.key}`).startsWith(t(`localities.${p.at}`));
  const list = useShowAll(places, FIRST_SHOWN);
  return (
    <>
      <ul className={s.grid}>
        {list.rows.map((p) => (
          <li key={`${p.key} ${p.at}`} className={s.place}>
            <PlaceIcon kind={p.kind} />
            <span className={s.words}>
              <span className={s.name}>{t(`names.${p.key}`)}</span>
              {say(p) && (
                <span className={s.at}>
                  <MapPin size={14} aria-hidden />
                  {t(`localities.${p.at}`)}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {list.button}
    </>
  );
}

export default function PlacesView({ locale, state, district, groups, elsewhere, inState, inIndia, source }: { locale: string; state: string; district: string; groups: PlaceGroup[]; elsewhere: OldPlace[]; inState: number | null; inIndia: number | null; source: FactSource }) {
  const t = useTranslations("page_places");
  const tf = useTranslations("page_facts");
  const f = useFormat();
  const areaName = useAreaName(state, district);
  const stateName = usePlaceText().state(state);
  const name = areaName(null);
  const base = `/${locale}/${state}/${district}`;
  const [a, b] = groups;
  const special = ({ mumbai: "mumbai", "new-delhi": "delhi" } as const)[district];

  const answer = !a
    ? t("answer.none", { district: name, state: stateName, n: f.number(inState ?? 0) })
    : b
      ? t("answer.two", { a: areaName(a.area), x: a.total, b: areaName(b.area), y: b.total })
      : t("answer.one", { district: name, n: a.total, x: t(`names.${a.places[0].key}`), y: t(`names.${a.places[1].key}`) });

  const counts = [
    ...groups.map((g) => ({ label: areaName(g.area), n: g.total })),
    ...(inState === null ? [] : [{ label: stateName, n: inState }]),
    ...(inIndia === null ? [] : [{ label: tf("india"), n: inIndia }]),
  ];

  return (
    <ModulePage>
      <PageHeader title="" description={answer} />

      <FactStack>
        {groups.map((g) => (
          <PictureCard key={g.area ?? "here"} icon={Castle} title={g.area ? areaName(g.area) : t("list.title")}>
            <PlaceCards places={g.places} />
            {g.places.length < g.total && <p className={s.foot}>{t("list.some", { shown: g.places.length, n: g.total })}</p>}
            {g.places.length === g.total && g.total <= FIRST_SHOWN && <p className={s.foot}>{t("list.all")}</p>}
            {g.places.length < g.total && (
              <a className={s.link} href={source.url} target="_blank" rel="noopener noreferrer">
                {t("list.full")}
                <ExternalLink size={16} aria-hidden />
              </a>
            )}
          </PictureCard>
        ))}

        {elsewhere.length > 0 && (
          <PictureCard icon={Castle} title={t("elsewhere.title", { state: stateName })}>
            <PlaceCards places={elsewhere} />
            <p className={s.foot}>{t("elsewhere.note", { district: name })}</p>
          </PictureCard>
        )}

        <FactPair>
          <PictureCard icon={ListOrdered} title={t("count.title")}>
            <ul className={s.counts}>
              {counts.map((c) => (
                <li key={c.label} className={s.count}>
                  <span>{c.label}</span>
                  <span>{f.number(c.n)}</span>
                </li>
              ))}
            </ul>
            <p className={s.foot}>{t("count.note")}</p>
          </PictureCard>
          <PictureCard icon={Info} title={t("not.title")}>
            <p className={s.foot} style={{ marginTop: 0 }}>{t("not.body")}</p>
            <p className={s.foot}>{t("not.time")}</p>
          </PictureCard>
        </FactPair>

        <SimpleWords title={t("why.title")}>{t("why.body")}</SimpleWords>
        <AskWhy base={base} questions={[t("ask.q1"), t("ask.q2"), t("ask.q3")]} who={t("ask.who")} />
        <NextStep
          base={base}
          state={state}
          district={district}
          options={[
            { topic: "map", question: t("next.q", { district: name }), action: t("next.a") },
            { topic: "quiz", question: t("nextQuiz.q", { district: name }), action: t("nextQuiz.a") },
          ]}
        />
        <FactNotes notes={[t("notes.entries"), t("notes.names"), ...(special ? [t(`notes.${special}`)] : [])]} sources={[{ source, what: t("source"), when: t("when") }]} />
        <PageActions locale={locale} district={district} moduleSlug="places" compare={false} shareText={answer} />
      </FactStack>
    </ModulePage>
  );
}
