/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Famous people — "Who are the well-known people from my district?"
//
//   title → how many, and how many were born here → one plain list: name,
//   years, field, birthplace, the short biography and the Wikipedia link.
//
// People born here come first. No search or filter: no district has more
// than ten people. Names, biographies and birthplaces are data, shown as saved.
"use client";
import { use } from "react";
import { useTranslations } from "next-intl";
import { useFamousPersonalities, type FamousPersonality } from "@/hooks/useRealtimeData";
import { Card, EmptyState, ErrorBlock, LoadingShell, ModulePage, PageHeader, useShowAll } from "@/components/district/ui";
import { PageActions } from "@/components/district/page-kit";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleNews from "@/components/district/ModuleNews";
import { personField } from "@/components/community/person-field";
import { scriptLang } from "@/lib/utils/script-lang";
import { useDistrictName } from "@/i18n/client";

/** A person as the API returns them (bornInDistrict is set by the API). */
type Person = FamousPersonality & { bornInDistrict?: boolean };

function PersonRow({ p, first }: { p: Person; first: boolean }) {
  const t = useTranslations("page_famous-personalities");
  const field = personField(p.category);
  const facts = [
    // "1920–2001" or "Born 1947". Never says that someone is alive.
    p.birthYear ? (p.deathYear ? t("yearsLived", { from: String(p.birthYear), to: String(p.deathYear) }) : t("yearsBorn", { from: String(p.birthYear) })) : null,
    field ? t(`fields.${field}`) : null,
    p.birthPlace,
  ].filter(Boolean);
  return (
    <li style={{ padding: 16, borderTop: first ? 0 : "1px solid var(--ftp-border)", display: "grid", gap: "4px 24px", gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))" }}>
      <div>
        <h2 className="ftp-title">
          {p.name}
          {p.nameLocal && p.nameLocal !== p.name && (
            <span lang={scriptLang(p.nameLocal)} style={{ marginInlineStart: 8, fontWeight: 400, color: "var(--ftp-text-2)" }}>{p.nameLocal}</span>
          )}
        </h2>
        {facts.length > 0 && <p className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>{facts.join(" · ")}</p>}
      </div>
      <div>
        <p lang="en" className="ftp-body ftp-prose">{p.bio || p.notable}</p>
        {p.wikiUrl && (
          <a href={p.wikiUrl} target="_blank" rel="noopener noreferrer" aria-label={t("readWikiAbout", { name: p.name })} className="ftp-body" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, marginBottom: -12, color: "var(--ftp-brand)", textDecoration: "underline" }}>
            {t("readWiki")}
          </a>
        )}
      </div>
    </li>
  );
}

export default function FamousPersonalitiesPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_famous-personalities");
  const { data, isLoading, error } = useFamousPersonalities(district, state);
  const name = useDistrictName(state, district);
  const saved = (data?.data ?? []) as Person[];
  const people = [...saved].sort((a, b) => Number(b.bornInDistrict === true) - Number(a.bornInDistrict === true));
  const born = people.filter((p) => p.bornInDistrict === true).length;
  const list = useShowAll(people, 8);

  return (
    <ModulePage>
      <PageHeader
        title={t("title")}
        description={people.length > 0 ? t("answer", { count: people.length, born: born === people.length ? "all" : born === 0 ? "none" : "some", n: born, name }) : undefined}
        backHref={`/${locale}/${state}/${district}`}
        // The data date of the list (not the time the page was served).
        freshness={data?.meta?.lastUpdated ? { asOf: data.meta.lastUpdated, thresholdHours: 24 * 90 } : undefined}
        source={{ label: "Wikipedia (CC-BY-SA)", href: "https://en.wikipedia.org" }}
      />
      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && people.length === 0 && <EmptyState title={t("noneListed", { name })} body={t("noneListedBody")} />}

      {!isLoading && !error && people.length > 0 && (
        <>
          <Card padding={0}>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {list.rows.map((p, i) => <PersonRow key={p.id} p={p} first={i === 0} />)}
            </ul>
          </Card>
          {list.button}
          <div style={{ marginTop: 24 }}>
            <AIInsightCard module="famous-personalities" district={district} />
          </div>
        </>
      )}
      <ModuleNews district={district} state={state} locale={locale} module="famous-personalities" />
      <div style={{ marginTop: 24 }}>
        <PageActions locale={locale} district={district} moduleSlug="famous-personalities" />
      </div>
    </ModulePage>
  );
}
