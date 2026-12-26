/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Famous people — "Who are the well-known people from my district?"
//
//   title → how many, and how many were born here → a card per person: initials,
//   field with its icon, name, years, birthplace, the short biography and the
//   Wikipedia link.
//
// People born here come first. No search or filter: no district has more
// than ten people. Names, biographies and birthplaces are data, shown as saved.
"use client";
import { use } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink, MapPin } from "lucide-react";
import { useFamousPersonalities, type FamousPersonality } from "@/hooks/useRealtimeData";
import { Card, CardGrid, ErrorBlock, Initials, LoadingShell, ModulePage, PageHeader, Pill, useShowAll } from "@/components/district/ui";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { PageActions } from "@/components/district/page-kit";
import AIInsightCard from "@/components/common/AIInsightCard";
import NotCollected, { useNotCollected } from "@/components/district/NotCollected";
import ModuleNews from "@/components/district/ModuleNews";
import { FIELD_ICON } from "@/components/community/field-icon";
import { personField } from "@/components/community/person-field";
import { scriptLang } from "@/lib/utils/script-lang";
import { useDistrictName } from "@/i18n/client";

/** A person as the API returns them (bornInDistrict is set by the API). */
type Person = FamousPersonality & { bornInDistrict?: boolean };

function PersonStory({ p }: { p: Person }) {
  const t = useTranslations("page_famous-personalities");
  const field = personField(p.category);
  // "1920–2001" or "Born 1947". Never says that someone is alive.
  const years = p.birthYear ? (p.deathYear ? t("yearsLived", { from: String(p.birthYear), to: String(p.deathYear) }) : t("yearsBorn", { from: String(p.birthYear) })) : null;
  return (
    <Card as="article" className="ftp-edge-top" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <Initials name={p.name} size={52} />
        <div style={{ flex: "1 1 auto", minWidth: 0 }}>
          <h2 className="ftp-title">
            {p.name}
            {p.nameLocal && p.nameLocal !== p.name && (
              <span lang={scriptLang(p.nameLocal)} style={{ marginInlineStart: 8, fontWeight: 400, color: "var(--ftp-text-2)" }}>{p.nameLocal}</span>
            )}
          </h2>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 10px", marginTop: 4 }}>
            {field && <Pill tone="brand" icon={FIELD_ICON[field]}>{t(`fields.${field}`)}</Pill>}
            {years && <span className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>{years}</span>}
          </div>
        </div>
      </div>
      <p lang="en" className="ftp-body ftp-prose">{p.bio || p.notable}</p>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0 16px", marginTop: "auto" }}>
        {p.birthPlace && (
          <p className="ftp-body" style={{ display: "flex", alignItems: "flex-start", gap: 6, color: "var(--ftp-text-2)" }}>
            <MapPin size={16} aria-hidden style={{ flexShrink: 0, marginTop: 2, color: "var(--hue)" }} />
            {p.birthPlace}
          </p>
        )}
        {p.wikiUrl && (
          <a href={p.wikiUrl} target="_blank" rel="noopener noreferrer" aria-label={t("readWikiAbout", { name: p.name })} className="ftp-link" style={{ gap: 6 }}>
            {t("readWiki")}
            <ExternalLink size={14} aria-hidden />
          </a>
        )}
      </div>
    </Card>
  );
}

export default function FamousPersonalitiesPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_famous-personalities");
  const { data, isLoading, error } = useFamousPersonalities(district, state);
  const name = useDistrictName(state, district);
  const { why } = useNotCollected("famous-personalities", state, district);
  const saved = (data?.data ?? []) as Person[];
  const people = [...saved].sort((a, b) => Number(b.bornInDistrict === true) - Number(a.bornInDistrict === true));
  const born = people.filter((p) => p.bornInDistrict === true).length;
  const list = useShowAll(people, 6);

  return (
    <ModulePage>
      <PageHeader
        about={!isLoading && !error && people.length === 0 ? null : undefined}
        title={t("title")}
        description={people.length > 0 ? t("answer", { count: people.length, born: born === people.length ? "all" : born === 0 ? "none" : "some", n: born, name }) : isLoading || error ? undefined : why}
        backHref={`/${locale}/${state}/${district}`}
        // The data date of the list (not the time the page was served).
        freshness={data?.meta?.lastUpdated ? { asOf: data.meta.lastUpdated, thresholdHours: 24 * 90 } : undefined}
        source={people.length > 0 ? { label: "Wikipedia (CC-BY-SA)", href: "https://en.wikipedia.org" } : undefined}
      />
      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && people.length === 0 && <NotCollected topic="famous-personalities" state={state} district={district} portals={[]} rti={false} />}

      {!isLoading && !error && people.length > 0 && (
        <>
          <CardGrid cols="repeat(auto-fit, minmax(min(360px, 100%), 1fr))">
            {list.rows.map((p) => <PersonStory key={p.id} p={p} />)}
          </CardGrid>
          {list.button}
          <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />
          <div style={{ marginTop: 24 }}>
            <AIInsightCard module="famous-personalities" district={district} />
          </div>
        </>
      )}
      <TopicNext locale={locale} state={state} district={district} topic="famous-personalities" />

      <ModuleNews district={district} state={state} locale={locale} module="famous-personalities" />
      <div style={{ marginTop: 24 }}>
        <PageActions locale={locale} district={district} moduleSlug="famous-personalities" />
      </div>
    </ModulePage>
  );
}
