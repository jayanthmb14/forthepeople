/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Find work: first the doors to knock on (official websites, each with whom
// it is for), then the picture of jobs in the state, then other chances on
// this site. The survey has no figure for a district, and the page says so.
// Words: "page_find-work"; common ones in "page_facts".
"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, BriefcaseBusiness, Building2, ExternalLink, GraduationCap, Phone, Scale, ShieldAlert, Sparkles, UserRound, UsersRound, type LucideIcon } from "lucide-react";
import { IconChip, ModulePage, PageHeader, PictureCard, SimpleWords } from "@/components/district/ui";
import { Pictogram } from "@/components/district/visuals";
import { AskWhy, CompareCard, FactNotes, FactPair, FactStack, useAreaName } from "@/components/facts/parts";
import { PageActions } from "@/components/district/page-kit";
import { TopicIcon } from "@/components/layout/TopicTile";
import { useFreshness } from "@/hooks/useFreshness";
import { useFormat, usePlaceText } from "@/i18n/client";
import { topicApplies } from "@/lib/constants/state-config";
import { topicHasContent } from "@/lib/freshness";
import { topicHref } from "@/lib/topics";
import type { Comparison, FactSource } from "@/lib/facts";
import type { Portal, PortalKind } from "./portals";
import s from "./find-work.module.css";

const KIND_ICON: Record<PortalKind, LucideIcon> = { jobs: BriefcaseBusiness, learn: GraduationCap, office: Building2 };
const MORE = ["exams", "made-here", "schemes"] as const;

/** A hundred young people who want work; the last `n` stand out: they have none yet. */
function PeopleField({ n }: { n: number }) {
  return (
    <div aria-hidden className={s.field}>
      {Array.from({ length: 100 }, (_, i) => <span key={i} className={i < n ? s.without : s.with}><UserRound /></span>)}
    </div>
  );
}

export default function FindWorkView({ locale, state, district, sites, everyone, young, working, sources }: { locale: string; state: string; district: string; sites: Portal[]; everyone: Comparison; young: Comparison; working: Comparison; sources: { survey: FactSource; links: FactSource } }) {
  const t = useTranslations("page_find-work");
  const tf = useTranslations("page_facts");
  const f = useFormat();
  const name = useAreaName(state, district)(null);
  const stateName = usePlaceText().state(state);
  const { datasets } = useFreshness(state, district);
  const base = `/${locale}/${state}/${district}`;
  const whole = (v: number) => f.number(Math.round(v));
  const exact = (v: number) => t("of100", { n: f.number(v) });
  const more = MORE.filter((x) => topicApplies(x, state, district) && topicHasContent(x, datasets));

  return (
    <ModulePage>
      <PageHeader title="" description={young.state === null || everyone.state === null ? t("answer.links") : `${t("answer.links")} ${t("answer.jobs", { state: stateName, all: whole(everyone.state), young: whole(young.state) })}`} />

      <FactStack>
        <section aria-labelledby="where">
          <h2 id="where" className={s.heading}>{t("where.title")}</h2>
          <p className={s.intro}>{t("where.intro")}</p>
          <ul className={s.sites} data-n={sites.length}>
            {sites.map((x) => (
              <li key={x.key}>
                <a href={x.url} target="_blank" rel="noopener noreferrer" className={`ftp-card ftp-card-link ${s.site}`}>
                  <span className={s.siteTop}>
                    <IconChip icon={KIND_ICON[x.kind]} size={40} />
                    <span className={s.kind}>{t(`kind.${x.kind}`)}</span>
                  </span>
                  <strong className={s.siteName}>{t(`sites.${x.key}.name`)}</strong>
                  <span className={s.who}>{t(`sites.${x.key}.who`)}</span>
                  <span className={s.open}>
                    {t("where.open", { site: x.host })}
                    <ExternalLink size={16} aria-hidden />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <div role="note" className={`ftp-card ${s.warn}`}>
          <ShieldAlert size={24} aria-hidden />
          <div>
            <p className={s.warnText}><strong>{t("safe.title")}</strong> {t("safe.body")}</p>
            <a href="tel:1930" className={s.call}><Phone size={18} aria-hidden />{t("safe.call")}</a>
          </div>
        </div>

        <FactPair>
          {young.state !== null && (
            <PictureCard icon={UsersRound} title={t("young.title", { state: stateName })}>
              <div className={s.beside}>
                <PeopleField n={Math.round(young.state)} />
                <div className={s.words}>
                  <p className={s.big}><strong className="ftp-num">{t("aboutOf100", { n: whole(young.state) })}</strong></p>
                  <p className={s.text}>{t("young.text")}</p>
                  {everyone.state !== null && <p className={s.small}>{t("young.everyone", { n: f.number(everyone.state) })}</p>}
                </div>
              </div>
            </PictureCard>
          )}
          <CompareCard
            c={young}
            state={state}
            title={t("compare.title")}
            icon={Scale}
            format={exact}
            words={(v, names) => t(`compare.${v}`, names)}
            note={everyone.state !== null && everyone.india !== null ? t("compare.everyone", { state: stateName, x: f.number(everyone.state), india: tf("india"), y: f.number(everyone.india) }) : undefined}
          />
        </FactPair>

        <FactPair>
          {working.state !== null && (
            <PictureCard icon={BriefcaseBusiness} title={t("working.title", { state: stateName })}>
              <Pictogram filled={working.state / 10} total={10} icon={UserRound} label={t("working.text", { n: whole(working.state) })} />
              <p className={s.small}>{working.india === null ? "" : `${t("working.india", { n: whole(working.india) })} `}{t("working.others")}</p>
            </PictureCard>
          )}
          {more.length > 0 && (
            <PictureCard icon={Sparkles} title={t("more.title", { district: name })}>
              <ul className={s.more}>
                {more.map((x) => (
                  <li key={x}>
                    <Link href={topicHref(base, x)} className={s.moreLink}>
                      <TopicIcon slug={x} />
                      <span className={s.moreWords}>
                        <strong>{t(`more.${x}.q`)}</strong>
                        <span>{t(`more.${x}.a`)}</span>
                      </span>
                      <ArrowRight size={20} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </PictureCard>
          )}
        </FactPair>

        <SimpleWords title={t("why.title")}>{t("why.body")}</SimpleWords>
        <AskWhy base={base} questions={[t("ask.q1", { district: name }), t("ask.q2"), t("ask.q3")]} who={t("ask.who")} />
        <FactNotes
          notes={[t("notes.district", { district: name, state: stateName }), t("notes.survey"), t("notes.links"), ...(state === "karnataka" ? [t("notes.karnataka")] : [])]}
          sources={[
            { source: sources.survey, what: t("source.survey"), when: t("source.surveyWhen") },
            { source: sources.links, what: t("source.links"), when: t("source.linksWhen") },
          ]}
        />
        <PageActions locale={locale} district={district} moduleSlug="find-work" compare={false} shareText={t("share", { district: name })} />
      </FactStack>
    </ModulePage>
  );
}
