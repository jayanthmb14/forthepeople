/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The three picture cards of a district's overview: who runs it, who lives
// there, what is being built. Each reads one line of src/lib/overview.ts and
// is left out when that has nothing. A person or a project opens its own entry.
"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Initials, PictureCard } from "@/components/district/ui";
import { CompareBars, Ring } from "@/components/district/visuals";
import { CategoryGlyph } from "@/components/graphics/CategoryGlyph";
import { projectKindGlyph } from "@/components/graphics/category-map";
import { entryHash } from "@/hooks/useLinkedEntry";
import { useFormat } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { STAGE_BAR } from "@/lib/civic/project-facts";
import { getPartyColor, partyName } from "@/lib/constants/party-colors";
import { useCensusCompare } from "@/components/demographics/useCensusCompare";
import { scriptLang } from "@/lib/utils/script-lang";
import { DAY, useCensusText, useOverviewQueries, type Place } from "./use-overview";
import s from "./overview.module.css";

/** Leaders, people and projects beside each other, as many columns as fit. */
export function SummaryCards(place: Place & { base: string }) {
  return (
    <div className={s.fit}>
      <div className={s.cards}>
        <LeadersCard {...place} />
        <PeopleCard {...place} />
        <ProjectsCard {...place} />
      </div>
    </div>
  );
}

function LeadersCard({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_overview.contact");
  const f = useFormat();
  const { data } = useQuery(apiQuery(useOverviewQueries(place).contacts));
  if (!data || (data.people.length === 0 && data.mps === 0)) return null;
  const hasHead = data.people.some((p) => p.post === "collector" || p.post === "dc" || p.post === "dm");
  const notes = [
    !hasHead && t("noHead"),
    data.mps > 1 && t("mps", { n: data.mps }),
    data.checkedAt && t("checked", { date: f.date(data.checkedAt, DAY) }),
  ].filter(Boolean);
  return (
    <PictureCard topic="leadership" title={t("title")} href={`${base}/leadership`} more={t("all")} className={s.leaders}>
      <ul className={s.people}>
        {data.people.map((p) => (
          <li key={p.id} className={s.row}>
            <Initials name={p.name} size={40} />
            <span className={s.who}>
              <span className={s.small}>{t(`post.${p.post}`)}</span>
              <span className={s.nameLine} lang="en">
                <Link href={`${base}/leadership${entryHash("leader", p.id)}`} className={`${s.name} ${s.rowLink}`}>{p.name}</Link>
                {p.party && (
                  <span className={s.small}>
                    <span aria-hidden className={s.dot} style={{ background: getPartyColor(partyName(p.party)).border }} />
                    {partyName(p.party)}
                  </span>
                )}
                {p.area && <span className={s.small}>{p.area}</span>}
              </span>
              {(p.phone || p.email) && (
                <span className={s.contact}>
                  {p.phone && <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="ftp-link">{p.phone}</a>}
                  {p.email && <a href={`mailto:${p.email}`} className="ftp-link">{p.email}</a>}
                </span>
              )}
            </span>
            <ChevronRight size={16} aria-hidden />
          </li>
        ))}
      </ul>
      {/* Few names: what is missing is said in the room they leave. */}
      {notes.length > 0 && (data.people.length > 3 ? <p className={s.small}>{notes.join(" ")}</p> : <p className={`${s.panel} ${s.said}`}>{notes.join(" ")}</p>)}
    </PictureCard>
  );
}

function PeopleCard({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_overview.people");
  const tf = useTranslations("page_overview.figures");
  const f = useFormat();
  const { census } = useCensusText();
  const { data } = useQuery(apiQuery(useOverviewQueries(place).people));
  const compare = useCensusCompare(place.state);
  if (!data) return null;
  const { literacy, literacyMen, literacyWomen, sexRatio } = data;
  const byGroup = literacy === null && literacyMen !== null && literacyWomen !== null;
  if (literacy === null && !byGroup && sexRatio === null) return null;
  const beside = data.dataset === "Census 2011" ? compare("literacy", literacy) : undefined;
  const b = (c: React.ReactNode) => <strong>{c}</strong>;
  const pct = (n: number) => `${f.number(n, { maximumFractionDigits: 1 })}%`;
  return (
    <PictureCard topic="population" title={t("title")} href={`${base}/population`}>
      {literacy !== null && (
        <div className={s.panel}>
          <Ring pct={literacy} size={92} beside label={t.rich("readWrite", { n: f.number(Math.round(literacy)), b })} />
        </div>
      )}
      {byGroup && (
        <div className={s.panel}>
          <p className={s.panelTitle}>{t("canRead")}</p>
          <CompareBars label={t("canRead")} max={100} rows={[{ label: t("women"), value: literacyWomen, text: pct(literacyWomen) }, { label: t("men"), value: literacyMen, text: pct(literacyMen) }]} />
        </div>
      )}
      {sexRatio !== null && (
        <div className={s.panel}>
          <p className={s.panelTitle}>{t("womenPerMen", { n: f.number(sexRatio) })}</p>
          <CompareBars label={t("womenPerMen", { n: f.number(sexRatio) })} rows={[{ label: t("women"), value: sexRatio, text: f.number(sexRatio) }, { label: t("men"), value: 1000, text: f.number(1000) }]} />
        </div>
      )}
      <p className={s.small}>{[census(data.dataset), beside && `${tf("literacy")}: ${beside}`].filter(Boolean).join(". ")}</p>
    </PictureCard>
  );
}

function ProjectsCard({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_overview.projects");
  const f = useFormat();
  const locale = useLocale();
  const { data } = useQuery(apiQuery(useOverviewQueries(place).projects));
  if (!data) return null;
  const stages = STAGE_BAR.filter((k) => data.counts[k] > 0);
  return (
    <PictureCard topic="infrastructure" title={t("title")} href={`${base}/infrastructure`}>
      <div>
        <div className={s.bar} aria-hidden>
          {stages.map((k) => <span key={k} data-stage={k} style={{ flexGrow: data.counts[k] }} />)}
        </div>
        <ul className={s.legend}>
          {stages.map((k) => (
            <li key={k}>
              <span aria-hidden data-stage={k} />
              {t(`count.${k}`, { n: f.number(data.counts[k]) })}
            </li>
          ))}
        </ul>
        {data.checkedAt && <p className={`${s.small} ${s.checked}`}>{t("checked", { date: f.date(data.checkedAt, DAY) })}</p>}
      </div>
      <ul className={s.works}>
        {data.top.map((p) => {
          const own = p.nameLocal && scriptLang(p.nameLocal) === locale ? p.nameLocal : null;
          return (
            <li key={p.id} className={s.row}>
              <CategoryGlyph pick={projectKindGlyph(p.kind)} size={36} chip />
              <span className={s.who}>
                <Link href={`${base}/infrastructure${entryHash("project", p.id)}`} className={`${s.work} ${s.rowLink}`} lang={own ? undefined : "en"}>{own ?? p.name}</Link>
                <span className={s.small}>{t(`stage.${p.stage}`)}</span>
              </span>
              <ChevronRight size={16} aria-hidden />
            </li>
          );
        })}
      </ul>
    </PictureCard>
  );
}
