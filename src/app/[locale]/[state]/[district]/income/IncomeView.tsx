/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Income & banks, on the pattern of the pages made from checked facts
// (GroundwaterView). Income is shown for a month, because people think in
// months; the yearly figure of the source stands under it. Words live in
// "page_income"; common ones in "page_facts".
"use client";

import { useTranslations } from "next-intl";
import { Landmark, PiggyBank, Scale, UserRound, UsersRound } from "lucide-react";
import { ModulePage, PageHeader, PictureCard, SimpleWords } from "@/components/district/ui";
import { CompareBars, HowItWorks } from "@/components/district/visuals";
import { AskWhy, CompareCard, FactNotes, FactPair, FactStack, NextStep, PhoneFold, useAreaName } from "@/components/facts/parts";
import { PageActions } from "@/components/district/page-kit";
import { useFormat, usePlaceText } from "@/i18n/client";
import type { Comparison, FactSource } from "@/lib/facts";
import s from "./income.module.css";

export interface Banks {
  /** Rupees lent here for every 100 kept here; null when no report gives it for the district. */
  lentOf100: number | null;
  /** ₹ crore: of the district, or of India when the district has no figure. */
  kept: number;
  lent: number;
}

const COIN = 10;

/** One coin for every 10 rupees; the last one is cut to what is left. */
function Coins({ rupees, lent }: { rupees: number; lent?: boolean }) {
  const n = rupees / COIN;
  return (
    <div aria-hidden className={lent ? `${s.coins} ${s.lent}` : s.coins}>
      {Array.from({ length: Math.max(10, Math.ceil(n)) }, (_, i) => {
        const part = Math.max(0, Math.min(1, n - i));
        return (
          <span key={i} className={s.slot}>
            {part < 1 && <span className={`${s.coin} ${s.empty}`} />}
            {part > 0 && <span className={s.coin} style={part < 1 ? { clipPath: `inset(0 ${Math.round((1 - part) * 100)}% 0 0)` } : undefined}>{`₹${COIN}`}</span>}
          </span>
        );
      })}
    </div>
  );
}

export default function IncomeView({ locale, state, district, income, year, banks, sources }: { locale: string; state: string; district: string; income: Comparison; year: string; banks: Banks; sources: { income: FactSource; india: FactSource | null; banks: FactSource } }) {
  const t = useTranslations("page_income");
  const f = useFormat();
  const name = useAreaName(state, district)(null);
  const stateName = usePlaceText().state(state);
  const base = `/${locale}/${state}/${district}`;
  const rupees = (v: number) => `₹${f.number(Math.round(v))}`;
  /** A year's figure for one month, to the nearest hundred rupees. */
  const monthly = (v: number) => `₹${f.number(Math.round(v / 12 / 100) * 100)}`;
  const lakhCrore = (crore: number) => t("banks.lakhCrore", { n: f.number(Math.round(crore / 100000)) });

  const own = income.here[0]?.value ?? null;
  const yearly = own ?? income.state;
  const place = own === null ? stateName : name;
  const of100 = banks.lentOf100 === null ? null : Math.round(banks.lentOf100);

  const incomeLine = yearly === null ? "" : own === null ? t("answer.state", { district: name, state: stateName, n: monthly(yearly) }) : t("answer.district", { district: name, n: monthly(yearly) });
  const bankLine = of100 === null ? "" : ` ${t("answer.banks", { n: f.number(of100) })}`;

  const notes = [
    t("notes.average"),
    t("notes.estimate"),
    ...(own === null ? [t("notes.noDistrict", { district: name })] : []),
    ...(own !== null && district === "mumbai" ? [t("notes.mumbai")] : []),
    ...(income.india === null ? [] : [t("notes.india")]),
    of100 === null ? t("notes.noBanks", { district: name, state: stateName }) : t("notes.banks"),
  ];

  return (
    <ModulePage>
      <PageHeader title="" description={incomeLine + bankLine} />

      <FactStack>
        <FactPair>
          {yearly !== null && (
            <PictureCard icon={UsersRound} title={t("month.title", { place })}>
              <p className={s.big}><strong className="ftp-num">{monthly(yearly)}</strong> {t("month.each")}</p>
              <div aria-hidden className={s.people}>
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} className={s.person}><UserRound /><span className={s.coin}>₹</span></span>
                ))}
              </div>
              <p className={s.text}>{t("month.explain")}</p>
              <p className={s.small}>{t("month.year", { n: rupees(yearly), year })}</p>
            </PictureCard>
          )}
          <CompareCard
            c={income}
            state={state}
            district={district}
            title={t(own === null ? "compare.india" : income.india === null ? "compare.state" : "compare.both")}
            icon={Scale}
            format={monthly}
            words={(v, names) => t(`verdict.${v}`, names)}
            note={income.india === null ? t("compare.noIndia", { year }) : t("compare.oldCount")}
          />
        </FactPair>

        <FactPair>
          <PictureCard icon={PiggyBank} title={t("banks.title")}>
            {of100 === null ? (
              <>
                <p className={s.text}>{t("banks.none", { district: name })}</p>
                <CompareBars label={t("banks.title")} rows={[{ label: t("banks.keptAll"), value: banks.kept, text: lakhCrore(banks.kept) }, { label: t("banks.lentAll"), value: banks.lent, text: lakhCrore(banks.lent) }]} />
                <p className={s.small}>{t("banks.allIndia")}</p>
              </>
            ) : (
              <>
                <div>
                  <div className={s.pile}>
                    <p className={s.pileHead}><span>{t("banks.kept")}</span> <strong className="ftp-num">₹100</strong></p>
                    <Coins rupees={100} />
                  </div>
                  <div className={s.pile}>
                    <p className={s.pileHead}><span>{t("banks.lent")}</span> <strong className="ftp-num">{rupees(of100)}</strong></p>
                    <Coins rupees={of100} lent />
                  </div>
                </div>
                <p className={s.text}>{t(of100 > 100 ? "banks.more" : "banks.less")}</p>
                <p className={s.small}>{t("banks.total", { kept: rupees(banks.kept), lent: rupees(banks.lent) })}</p>
              </>
            )}
          </PictureCard>
          <PictureCard icon={Landmark} title={t("how.title")}>
            <PhoneFold><div className={s.steps}><HowItWorks steps={[1, 2, 3].map((i) => ({ title: t(`how.s${i}`), body: t(`how.b${i}`) }))} /></div></PhoneFold>
          </PictureCard>
        </FactPair>

        <SimpleWords title={t("why.title")}>{t("why.body")}</SimpleWords>
        <AskWhy base={base} questions={[t("ask.q1", { district: name }), t("ask.q2"), t("ask.q3")]} who={t("ask.who")} />
        <NextStep
          base={base}
          state={state}
          district={district}
          options={[
            { topic: "find-work", question: t("next.q"), action: t("next.a") },
            { topic: "schemes", question: t("nextLoan.q"), action: t("nextLoan.a") },
            { topic: "made-here", question: t("nextMade.q"), action: t("nextMade.a") },
          ]}
        />
        <FactNotes
          notes={notes}
          sources={[
            { source: sources.income, what: t(own === null ? "source.stateIncome" : "source.districtIncome"), when: t("source.year", { year }) },
            ...(sources.india ? [{ source: sources.india, what: t("source.india"), when: t("source.year", { year }) }] : []),
            { source: sources.banks, what: t(of100 === null ? "source.banksIndia" : "source.banks"), when: t("source.banksWhen") },
          ]}
        />
        <PageActions locale={locale} district={district} moduleSlug="income" compare={false} shareText={incomeLine} />
      </FactStack>
    </ModulePage>
  );
}
