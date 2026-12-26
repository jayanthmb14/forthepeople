/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Road safety, from the ministry's yearly report. One small figure of a
// person for everyone who died in a month (a day, for a whole state), then
// what to do when you see an accident. Calm words: no blame, no fear.
// Words live in "page_road-safety"; common ones in "page_facts".
"use client";

import { useTranslations } from "next-intl";
import { Ambulance, Bike, CarFront, Footprints, HardHat, HeartHandshake, MapPin, Motorbike, Phone, Scale, ShieldCheck, Siren, UserRound, type LucideIcon } from "lucide-react";
import { IconChip, ModulePage, PageHeader, PictureCard, SimpleWords } from "@/components/district/ui";
import { CompareBars } from "@/components/district/visuals";
import { AskWhy, CompareCard, FactNotes, FactPair, FactStack, NextStep, PhoneFold, useAreaName } from "@/components/facts/parts";
import { PageActions } from "@/components/district/page-kit";
import { PhoneCard } from "@/components/services-2/cards";
import { useFormat, usePlaceText } from "@/i18n/client";
import { ambulanceNumber, hasOwnAmbulance } from "@/lib/civic/ambulance";
import type { Comparison, FactSource } from "@/lib/facts";
import type { CityKey, WhoKey } from "./figures";
import s from "./road.module.css";

const WHO_ICON: Record<WhoKey, LucideIcon> = { twoWheeler: Motorbike, foot: Footprints, car: CarFront };
/** 2024 was a leap year. */
const DAYS = 366;
/** The government's own words on helping after an accident (Motor Vehicles Act, section 134A, and its rules of 2020). */
const HELPER_LAW: FactSource = { name: "Rules published for protection of Good Samaritans, Press Information Bureau, Ministry of Road Transport and Highways", url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=1660551", asOf: "2020-10-01" };

interface Props {
  locale: string;
  state: string;
  district: string;
  /** The city the report counts; null: only the state has a figure. */
  city: CityKey | null;
  deaths: number | null;
  accidents: number | null;
  severity: Comparison;
  india: { deaths: number; perLakh: number };
  who: { key: WhoKey; value: number }[];
  noHelmet: { all: number; behind: number };
  source: FactSource;
}

export default function RoadSafetyView({ locale, state, district, city, deaths, accidents, severity, india, who, noHelmet, source }: Props) {
  const t = useTranslations("page_road-safety");
  const f = useFormat();
  const areaName = useAreaName(state, district);
  const stateName = usePlaceText().state(state);
  const name = areaName(null);
  const place = city ? t(`city.${city}`) : stateName;
  const n = (v: number) => f.number(Math.round(v));
  const base = `/${locale}/${state}/${district}`;
  const ambulance = ambulanceNumber(state);

  // A month for a city, a day for a state: a number of people one can picture.
  const people = deaths === null ? 0 : Math.round(deaths / (city ? 12 : DAYS));
  const span = city ? "month" : "day";
  const answer = deaths === null ? "" : `${t(city ? "answer.city" : "answer.state", { place, district: name, n: n(deaths) })} ${t(`answer.${span}`, { n: n(people) })}`;
  const note = city === "new-delhi" ? "delhi" : city === "mumbai" ? "mumbai" : null;

  return (
    <ModulePage>
      <PageHeader title="" description={answer} />

      <FactStack>
        <FactPair>
          {deaths !== null && (
            <PictureCard icon={UserRound} title={t(`people.${span}`, { place })}>
              <div aria-hidden className={s.people} data-many={people > 60 || undefined}>
                {Array.from({ length: people }, (_, i) => <UserRound key={i} />)}
              </div>
              <p className={s.text}>{t(city ? "people.eachMonth" : "people.eachDay", { n: n(people) })}</p>
              {accidents !== null && <p className={s.text}>{t("people.year", { accidents: n(accidents), deaths: n(deaths) })}</p>}
              <p className={s.small}>{city ? t(note ? `scope.${note}` : "scope.city") : t("scope.state", { district: name })}</p>
            </PictureCard>
          )}
          <CompareCard
            c={severity}
            state={state}
            district={district}
            hereName={city ? place : undefined}
            title={t("compare.title")}
            icon={Scale}
            max={100}
            format={(v) => t("compare.of", { n: n(v) })}
            words={(v, names) => t(`compare.${v}`, names)}
            note={t("compare.note")}
          />
        </FactPair>

        <PictureCard icon={Siren} title={t("help.title")}>
          <div className={s.calls}>
            <PhoneCard pair icon={Siren} name={t("help.n112")} number="112" hint={t("help.tap")} ariaLabel={t("help.aria", { name: t("help.n112"), number: "112" })} />
            {hasOwnAmbulance(state) && <PhoneCard pair icon={Ambulance} name={t("help.ambulance")} number={ambulance} hint={t("help.tap")} ariaLabel={t("help.aria", { name: t("help.ambulance"), number: ambulance })} />}
          </div>
          <ul className={s.steps}>
            {([["call", Phone], ["where", MapPin], ["safe", ShieldCheck], ["law", HeartHandshake]] as const).map(([key, Icon]) => (
              <li key={key}>
                <IconChip icon={Icon} size={36} />
                <div>
                  <p className={s.stepName}>{t(`help.${key}.title`)}</p>
                  <p className={s.small}>{t(`help.${key}.text`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </PictureCard>

        <FactPair>
          <PictureCard icon={Bike} title={t("who.title")}>
            <p className={s.text}>{t("who.intro", { n: n(india.deaths), rate: n(india.perLakh) })}</p>
            <ul className={s.who}>
              {who.map((x) => (
                <li key={x.key}>
                  <IconChip icon={WHO_ICON[x.key]} size={36} />
                  <CompareBars label={t(`who.${x.key}`)} max={100} rows={[{ label: t(`who.${x.key}`), value: x.value, text: n(x.value) }]} />
                </li>
              ))}
            </ul>
            <p className={s.rest}>{t("who.rest", { n: n(100 - who.reduce((sum, x) => sum + Math.round(x.value), 0)) })}</p>
          </PictureCard>
          <PictureCard icon={HardHat} title={t("helmet.title")}>
            <p className={s.big}><span className="ftp-num">{n(noHelmet.all)}</span></p>
            <p className={s.text}>{t("helmet.all", { n: n(noHelmet.all / DAYS) })}</p>
            <PhoneFold>
              <p className={s.text}>{t("helmet.behind", { n: n((noHelmet.behind / noHelmet.all) * 100) })}</p>
              <p className={s.small}>{t("helmet.note")}</p>
            </PhoneFold>
          </PictureCard>
        </FactPair>

        <SimpleWords title={t("why.title")}>{t("why.body")}</SimpleWords>
        <AskWhy base={base} questions={[t("ask.q1"), t("ask.q2"), t("ask.q3")]} who={t("ask.who")} />
        <NextStep
          base={base}
          state={state}
          district={district}
          options={[
            { topic: "responsibility", question: t("next.q"), action: t("next.a") },
            { topic: "citizen-corner", question: t("nextHelp.q"), action: t("nextHelp.a") },
          ]}
        />
        <FactNotes
          notes={[
            t("notes.police"),
            city ? t("notes.city") : t("notes.missing", { district: name }),
            t("notes.about"),
            t("notes.rate"),
            t("notes.size"),
            ...(state === "west-bengal" ? [t("notes.bengal")] : []),
          ]}
          sources={[
            { source, what: t("source.report"), when: t("source.reportWhen") },
            { source: HELPER_LAW, what: t("source.law"), when: t("source.lawWhen") },
          ]}
        />
        <PageActions locale={locale} district={district} moduleSlug="road-safety" compare={false} shareText={answer} />
      </FactStack>
    </ModulePage>
  );
}
