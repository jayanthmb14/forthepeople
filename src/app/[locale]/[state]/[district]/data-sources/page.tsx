/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Where our data comes from — "Where does each dataset come from, and how old
// is the newest part of it?"
//
//   title → how many topics have data and how many are out of date → one
//   bar: how the data reaches us → the datasets in three lists (collected
//   automatically, entered by hand or found in the news, fixed publications),
//   each row with the emoji of its page, six rows first → what this district
//   does not have yet → our rule and the update log → Share. A row opens a
//   sheet with the rest.
//
// The facts come from two places, never from hopeful labels:
//    how each dataset reaches us: src/lib/constants/dataset-collection.ts
//      ("automatic" only when a cron collects it; tests/dataset-collection.test.ts);
//    rows and newest date per district: GET /api/data/dataset-dates.
// Source names are shown in the reader's language (useSourceName).
"use client";

import { use, useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { BookOpen, CloudRain, Droplets, PencilLine, RefreshCw, ShieldCheck, Sparkles, Waypoints, type LucideIcon } from "lucide-react";
import IconTitle from "@/components/community/IconTitle";
import TopicChip from "@/components/community/TopicChip";
import { getModuleMeta, hueClass } from "@/lib/design/hues";
import s from "./data-sources.module.css";
import { Card, EmptyState, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, PictureCard, Pill, PrimaryButton, Section, ToolbarButton, useShowAll } from "@/components/district/ui";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { PageActions, ageInDays, isOlderThan, useClientNow } from "@/components/district/page-kit";
import { Row as ListRow, Rows } from "@/components/services-2/rows";
import {
  DATASETS,
  collectionFor,
  type Collection,
  type DatasetDate,
  type DatasetDatesPayload,
  type DatasetInfo,
} from "@/lib/constants/dataset-collection";
import { useFreshness } from "@/hooks/useFreshness";
import { topicSummary } from "@/lib/freshness";
import { districtTopics } from "@/lib/topics";
import { useSourceName } from "@/hooks/useSourceName";
import { moduleSourceNames } from "@/components/district/shell/sources";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { datasetDatesUrl } from "@/lib/page-queries";

/** Where a dataset's source names come from when the registry key differs from the page slug. */
const SOURCE_MODULE: Record<string, string> = { dams: "water", soil: "farm", budget: "budget" };
/** Publisher names for datasets whose page lists more sources than this dataset uses. */
const OWN_SOURCES: Record<string, string[]> = {
  weather: ["OpenWeatherMap"],
  rainfall: ["India Meteorological Department (IMD)", "State rain monitoring centres (e.g. KSNDMC)"],
};

/** Datasets whose period is a fiscal year ("2024-25"). */
const FISCAL_KEYS = new Set(["budget", "housing"]);
/** A fiscal year's figures count as current for a year after it ends. */
const FY_GRACE_HOURS = 365 * 24;
/** Source names shown on a row (the sheet lists them all). */
const ROW_SOURCES = 2;

/** The three lists, in order, and which kinds of collection each holds. */
const GROUPS: Array<{ id: "auto" | "hand" | "published"; kinds: Collection[]; icon: LucideIcon }> = [
  { id: "auto", kinds: ["auto"], icon: RefreshCw },
  { id: "hand", kinds: ["hand", "news"], icon: PencilLine },
  { id: "published", kinds: ["published"], icon: BookOpen },
];

/** Datasets that share a page with another one, or have none: their own icon. */
const OWN_ICON: Record<string, LucideIcon> = { rainfall: CloudRain, soil: Droplets, aiSummaries: Sparkles };

interface Row {
  info: DatasetInfo;
  kind: Collection;
  date: DatasetDate;
  /** Past the dataset's own limit; `days` says by how much. */
  old: boolean;
  days: number;
}

export default function DataSourcesPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_data-sources");
  const tv = useTranslations("page_verify");
  const fresh = useFreshness(state, district);
  const f = useFormat();
  const mt = useModuleText();
  const sourceName = useSourceName();
  const districtName = useDistrictName(state, district);
  const base = `/${locale}/${state}/${district}`;
  const num = (n: number) => f.number(n);
  const now = useClientNow();
  const [openKey, setOpenKey] = useState<string | null>(null);
  // Stable, so the sheet's focus handling does not re-run on every render.
  const closeSheet = useCallback(() => setOpenKey(null), []);

  const { data, isLoading, error } = useQuery<DatasetDatesPayload>({
    ...apiQuery<DatasetDatesPayload>(datasetDatesUrl(district)),
  });

  const rows: Row[] = useMemo(() => {
    if (!data) return [];
    return DATASETS.map((info) => {
      const date = data.datasets[info.key] ?? { rows: 0, newest: null, period: null };
      const kind = collectionFor(info, district);
      // A budget for a fiscal year that ended more than a year ago is old,
      // however recently we entered it ("2024-25" ends on 31 March 2025).
      const fy = FISCAL_KEYS.has(info.key) && date.period ? /^(\d{4})-\d{2}$/.exec(date.period) : null;
      const fyEnd = fy ? new Date(Date.UTC(Number(fy[1]) + 1, 2, 31)).toISOString() : null;
      // Ages need the reader's clock, known only after hydration.
      if (!now) return { info, kind, date, old: false, days: 0 };
      if (fyEnd && isOlderThan(fyEnd, FY_GRACE_HOURS, now)) return { info, kind, date, old: true, days: ageInDays(fyEnd, now) };
      const old = info.dateKind !== "none" && Boolean(info.maxAgeHours && isOlderThan(date.newest, info.maxAgeHours, now));
      return { info, kind, date, old, days: ageInDays(date.newest, now) };
    });
  }, [data, district, now]);

  const withData = rows.filter((r) => r.date.rows > 0);
  const name = (key: string) => t(`datasets.${key}`);
  // The topics the sentence above counts as empty (tenders and hospitals have
  // no row in this page's list), then the empty datasets of the other topics.
  const missingTopics = fresh.datasets.length > 0 ? districtTopics(fresh.datasets).missing.map((m) => m.slug) : [];
  const missing: Array<{ label: string; emoji?: string }> = [
    ...missingTopics.map((slug) => ({ label: mt.label(slug), emoji: getModuleMeta(slug)?.emoji })),
    ...rows.filter((r) => r.date.rows === 0 && !missingTopics.includes(r.info.slug ?? "")).map((r) => ({ label: name(r.info.key), emoji: getModuleMeta(r.info.slug ?? "")?.emoji })),
  ];
  const groups = GROUPS.map((g) => ({ ...g, rows: withData.filter((r) => g.kinds.includes(r.kind)) })).filter((g) => g.rows.length > 0);
  const sourcesOf = (r: Row): string[] =>
    (OWN_SOURCES[r.info.key] ?? (r.info.slug || SOURCE_MODULE[r.info.key] ? moduleSourceNames(SOURCE_MODULE[r.info.key] ?? (r.info.slug as string), state, district) : [])).map(sourceName);
  const howLine = (r: Row) => (r.kind === "auto" && r.info.every ? t("how.autoEvery", { every: t(`every.${r.info.every}`) }) : t(`how.${r.kind}`));
  const dayText = (iso: string) => f.date(iso, { day: "numeric", month: "short", year: "numeric" });
  /** Rainfall "2024-12" → "December 2024"; budget/housing "2024-25" → "FY 2024-25"; other periods as published. */
  const periodText = (key: string, p: string) => {
    const ym = /^(\d{4})-(\d{2})$/.exec(p);
    if (key === "rainfall" && ym) return f.date(Date.UTC(Number(ym[1]), Number(ym[2]) - 1, 15), { month: "long", year: "numeric" });
    if (FISCAL_KEYS.has(key)) return t("fiscalYear", { fy: p });
    return p;
  };
  const dateLine = (r: Row): string => {
    if (r.info.dateKind === "none") return t("date.none");
    if (r.info.dateKind === "period") return r.date.period ? periodText(r.info.key, r.date.period) : t("date.none");
    if (!r.date.newest) return t("date.none");
    return r.info.dateKind === "checked" ? t("date.checked", { date: dayText(r.date.newest) }) : dayText(r.date.newest);
  };
  const open = openKey ? rows.find((r) => r.info.key === openKey) ?? null : null;

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("data-sources")}
        description={fresh.datasets.length > 0 ? tv("summary", { ...topicSummary(fresh.datasets), district: districtName }) : undefined}
        backHref={base}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}

      {data && withData.length === 0 && <EmptyState title={t("emptyTitle")} body={t("emptyBody", { district: districtName })} />}
      {groups.length > 1 && (
        <PictureCard icon={Waypoints} title={t("reachTitle")}>
          <div aria-hidden className={s.bar}>
            {groups.map((g) => <span key={g.id} data-group={g.id} style={{ flexGrow: g.rows.length }} />)}
          </div>
          <ul className={s.legend}>
            {groups.map((g) => (
              <li key={g.id}>
                <span aria-hidden data-group={g.id} />
                <strong className="ftp-num">{num(g.rows.length)}</strong> {t(`group.${g.id}`)}
              </li>
            ))}
          </ul>
        </PictureCard>
      )}
      {groups.map((g) => (
        <Group
          key={g.id}
          title={t(`group.${g.id}`)}
          hint={t(`groupHint.${g.id}`)}
          icon={g.icon}
          rows={g.rows}
          onOpen={setOpenKey}
          name={name}
          sources={sourcesOf}
          // Several editions ("Census 2011 · NITI MPI 2023"): the row names the first, the sheet all.
          when={(r) => (r.old ? <Pill tone="warn">{t("old", { n: r.days })}</Pill> : dateLine(r).split(" · ")[0])}
        />
      ))}

      {/* Said once, not as empty rows. */}
      {data && missing.length > 0 && (
        <Section title={t("missingTitle", { district: districtName })}>
          <ul className={s.missing}>
            {missing.map((m) => (
              <li key={m.label} className="ftp-fact">
                {m.emoji && <span aria-hidden className="ftp-emoji">{m.emoji}</span>}
                <span>{m.label}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Card style={{ display: "flex", alignItems: "flex-start", gap: 12, marginTop: 24 }}>
        <IconChip icon={ShieldCheck} />
        <div style={{ minWidth: 0 }}>
          <p className="ftp-body ftp-prose">{t("rule")}</p>
          <Link href={`${base}/update-log`} className="ftp-link" style={{ marginBottom: -10 }}>{t("updateLogLink")}</Link>
        </div>
      </Card>

      <div style={{ marginTop: 24 }}>
        <PageActions locale={locale} district={district} moduleSlug="data-sources" compare={false} />
      </div>

      {/* Everything about one dataset. */}
      <DetailSheet
        open={open !== null}
        onClose={closeSheet}
        title={open ? name(open.info.key) : ""}
        media={open ? <TopicChip slug={open.info.slug} icon={OWN_ICON[open.info.key]} /> : undefined}
        hueClassName={open?.info.slug ? hueClass(open.info.slug) : undefined}
        footer={
          open ? (
            <>
              {open.info.url && <PrimaryButton href={open.info.url} external>{t("openSource")}</PrimaryButton>}
              {open.info.slug && <ToolbarButton href={`${base}/${open.info.slug}`}>{t("openPage", { page: mt.label(open.info.slug) })}</ToolbarButton>}
              {open.info.slug && <ToolbarButton href={`${base}/update-log?module=${encodeURIComponent(open.info.slug)}`}>{t("seeChanges")}</ToolbarButton>}
            </>
          ) : null
        }
      >
        {open && (
          <>
            <DetailList
              rows={[
                { label: t("rowSource"), value: sourcesOf(open).join(" · ") || (open.info.key === "aiSummaries" ? t("aiSource") : null) },
                { label: t("rowHow"), value: howLine(open) },
                { label: t("rowNewest"), value: dateLine(open) },
                { label: t("rowExpect"), value: open.info.maxAgeHours ? t("expectWithin", { n: Math.round(open.info.maxAgeHours / 24) }) : t("expectEvent") },
                { label: t("rowRows"), value: num(open.date.rows) },
                ...(open.info.key === "alerts" && open.date.active !== undefined ? [{ label: t("rowActive"), value: num(open.date.active) }] : []),
              ]}
            />
            <p className="ftp-body">{open.old ? t("sheetOld", { n: open.days }) : t(`sheetKind.${open.kind}`)}</p>
          </>
        )}
      </DetailSheet>
    </ModulePage>
  );
}

/** One list of datasets: name, publisher, and the date of the newest data. */
function Group({
  title,
  icon,
  hint,
  rows,
  onOpen,
  name,
  sources,
  when,
}: {
  title: string;
  icon: LucideIcon;
  hint: string;
  rows: Row[];
  onOpen: (key: string) => void;
  name: (key: string) => string;
  sources: (r: Row) => string[];
  when: (r: Row) => React.ReactNode;
}) {
  const list = useShowAll(rows);
  if (rows.length === 0) return null;
  return (
    <Section title={<IconTitle icon={icon}>{title}</IconTitle>}>
      <p className="ftp-body" style={{ margin: "-8px 0 12px", color: "var(--ftp-text-2)" }}>{hint}</p>
      <Rows>
        {list.rows.map((r) => {
          const src = sources(r);
          return (
            <ListRow
              key={r.info.key}
              media={<TopicChip slug={r.info.slug} icon={OWN_ICON[r.info.key]} />}
              title={name(r.info.key)}
              sub={src.length > 0 ? src.slice(0, ROW_SOURCES).join(" · ") : undefined}
              aside={when(r)}
              onOpen={() => onOpen(r.info.key)}
            />
          );
        })}
      </Rows>
      {list.button}
    </Section>
  );
}
