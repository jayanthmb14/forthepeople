/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 *
 * Government projects — every project the news and our records follow in
 * this district. Whole-country and whole-state projects are left out by
 * the API (LOCAL_INFRA).
 *
 *   header   the answer: how many projects, and how far they were on the
 *            day we last checked (never "now"), how many late
 *   stages   one bar: how many are being built, planned, finished, stopped
 *   list     one row per project: a picture of its kind, name, place, date,
 *            budget, stage and how much is done; being built first, the biggest
 *            first inside a stage; a row opens everything we know about that
 *            project (ProjectSheet)
 *   notes    how many have no source link
 *   why      why work has not started, when projects are only promised
 *   legal    the legal notice, closed
 *
 * Stage and kind come from src/lib/civic/project-facts (closed lists);
 * rows that are not building projects are left out there and counted here.
 */

"use client";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { use, useCallback, useMemo, useState } from "react";
import { Ban, ChartNoAxesColumn, ClipboardCheck, Hammer, Megaphone, type LucideIcon } from "lucide-react";
import { useInfrastructure, useOverview } from "@/hooks/useRealtimeData";
import type { InfraProject } from "@/hooks/useRealtimeData";
import { ModulePage, PageHeader, Chips, LoadingShell, ErrorBlock, EmptyState, PictureCard, Pill, useShowAll } from "@/components/district/ui";
import { ShareBar } from "@/components/district/pictures";
import css from "@/components/district/pictures.module.css";
import s from "./infra.module.css";
import { CategoryGlyph, projectKindGlyph } from "@/components/graphics";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { PageActions } from "@/components/district/page-kit";
import { Row, Rows } from "@/components/services-2/rows";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleNews from "@/components/district/ModuleNews";
import { useClientNow } from "@/hooks/useClientNow";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { downloadCSV } from "@/lib/csv";
import { scriptLang } from "@/lib/utils/script-lang";
import {
  STAGE_ORDER,
  budgetNow,
  finishDate,
  isLate,
  projectName,
  projectPoints,
  shownProgress,
  realProjects,
  sourceCount,
  type ProjectStage,
} from "@/lib/civic/project-facts";
import { hasCourtMention, kindOf, stageOf } from "./components/infra-utils";
import { useInfraText } from "./components/infra-i18n";
import { useLinkedEntry } from "@/hooks/useLinkedEntry";
import ProjectSheet from "./components/ProjectSheet";
import LegalFooter from "./components/LegalFooter";
import { NEWS_MAX_DAYS, newestUpdate } from "./components/news-age";

type StageFilter = "all" | "building" | "planned" | "late" | "completed" | "cancelled";

/** The API row carries the taluk, which the shared type leaves out. */
type ProjectRow = InfraProject & { talukId?: string | null };

/** Rows before "Show all"; a longer list also gets the stage filter. */
const FIRST_ROWS = 6;

/** The look of a stage: green when finished, red when stalled, else the page's colour or grey. */
const STAGE_PILL: Record<ProjectStage, { tone: "brand" | "live" | "danger" | "neutral"; icon?: LucideIcon }> = {
  building: { tone: "brand", icon: Hammer },
  announced: { tone: "neutral", icon: Megaphone },
  approved: { tone: "neutral", icon: ClipboardCheck },
  completed: { tone: "live" },
  stalled: { tone: "danger" },
  cancelled: { tone: "neutral", icon: Ban },
};

const num = (c: React.ReactNode) => <strong className="ftp-num">{c}</strong>;

function InfrastructurePageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const { t, f, m, kind, stage, scope, inr, monthYear, fullDate } = useInfraText();
  const districtName = useDistrictName(state, district);
  const { data, isLoading, error } = useInfrastructure(district, state);
  const { data: overview } = useOverview(district, state);
  const all = useMemo<ProjectRow[]>(() => (data?.data ?? []) as ProjectRow[], [data]);
  const [stageFilter, setStageFilter] = useState<StageFilter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const closeSheet = useCallback(() => setOpenId(null), []);
  useLinkedEntry("project", setOpenId); // from the overview: "#project-<id>"

  // News items (a renaming, a maintenance block) and doubles are left out.
  const projects = useMemo(
    () =>
      realProjects(all).sort(
        (a, c) => STAGE_ORDER[stageOf(a)] - STAGE_ORDER[stageOf(c)] || (budgetNow(c) ?? 0) - (budgetNow(a) ?? 0) || a.name.localeCompare(c.name),
      ),
    [all],
  );
  const now = useClientNow();
  const late = useMemo(() => new Set(projects.filter((p) => stageOf(p) !== "stalled" && isLate(p, now)).map((p) => p.id)), [projects, now]);

  const inFilter = (p: ProjectRow, x: StageFilter) => {
    const st: ProjectStage = stageOf(p);
    if (x === "all") return true;
    if (x === "late") return late.has(p.id) || st === "stalled";
    if (x === "planned") return st === "announced" || st === "approved";
    return st === x;
  };
  const countIn = (x: StageFilter) => projects.filter((p) => inFilter(p, x)).length;
  const counts = { building: countIn("building"), planned: countIn("planned"), completed: countIn("completed"), cancelled: countIn("cancelled") };
  const stalled = projects.filter((p) => stageOf(p) === "stalled").length;
  const noLink = projects.filter((p) => sourceCount(p) === 0).length;

  const { rows: shown, button } = useShowAll(projects.filter((p) => inFilter(p, stageFilter)), FIRST_ROWS);

  // Taluk names from the district overview (by id), in the reader's script when it matches.
  const taluks = overview?.data?.taluks ?? [];
  const placeOf = (p: ProjectRow) => {
    const tk = p.talukId ? taluks.find((x) => x.id === p.talukId) : undefined;
    if (!tk) return null;
    return tk.nameLocal && scriptLang(tk.nameLocal) === locale ? tk.nameLocal : tk.name;
  };

  /** The name in the reader's script, when the row has one. */
  const ownName = (p: ProjectRow) => (p.nameLocal && scriptLang(p.nameLocal) === locale ? p.nameLocal : null);

  /** "Finished Mar 2023", "Due Dec 2027", "Was due Jun 2025"; null when no date is published. */
  const dateOf = (p: ProjectRow): string | null => {
    const st = stageOf(p);
    if (st === "cancelled") return p.cancelledDate ? t("v5.card.cancelled", { date: monthYear(p.cancelledDate) }) : null;
    if (st === "completed") return p.completionDate ? t("v5.card.finished", { date: monthYear(p.completionDate) }) : null;
    const due = finishDate(p);
    if (!due) return null;
    const when = new Date(due);
    // Both dates known: say both. Reported late without a first date: say who says so.
    const first = p.originalEndDate ? new Date(p.originalEndDate) : null;
    if (first && when > first) return t("v5.card.moved", { first: monthYear(first.toISOString()), date: monthYear(when.toISOString()) });
    if (late.has(p.id) && when.getTime() >= now) return t("v5.card.lateDue", { date: monthYear(when.toISOString()) });
    return t(when.getTime() < now ? "v5.card.wasDue" : "v5.card.due", { date: monthYear(when.toISOString()) });
  };

  const open = openId ? projects.find((p) => p.id === openId) ?? null : null;
  const asOf = newestUpdate(projects);
  const joined = (list: string[]) => new Intl.ListFormat(f.intl, { type: "conjunction" }).format(list);
  // "1 was finished and 4 were promised or approved, but work had not started".
  const then = [
    ...(["completed", "building"] as const).map((k) => [k, counts[k]] as const),
    ["stalled", stalled] as const,
    ...(["planned", "cancelled"] as const).map((k) => [k, counts[k]] as const),
  ].filter(([, n]) => n > 0).map(([k, n]) => t(`v5.then.${k}`, { n }));
  // "5 announced or approved and 1 completed": only the stages that have projects.
  const stages = joined(
    (["building", "planned", "completed", "cancelled"] as const).filter((k) => counts[k] > 0).map((k) => t(`v5.count.${k}`, { n: m.num(counts[k]) })),
  );
  const answer =
    projects.length > 0 ? (
      <>
        {t.rich("v5.answer", { district: districtName, total: projects.length, num })}
{" "}
        {t(asOf ? "v5.checked" : "v5.checkedNoDate", { date: asOf ? fullDate(asOf) : "", list: joined(then) })}
        {late.size > 0 && <> {t.rich("v5.explainerLate", { late: late.size, num })}</>}
      </>
    ) : undefined;

  const onCsv = () =>
    downloadCSV(
      projects.map((p) => ({
        name: p.name,
        kind: kindOf(p),
        stage: stageOf(p),
        category_as_published: p.category,
        status_as_published: p.status,
        executing_agency: p.executingAgency ?? "",
        announced_by: p.announcedBy ?? "",
        budget_inr: budgetNow(p) ?? "",
        progress_pct: p.progressPct ?? "",
        delay_months: p.delayMonths ?? "",
        last_news: p.lastNewsAt ?? "",
        last_checked: p.lastVerifiedAt ?? "",
      })),
      `${district}-infrastructure.csv`,
    );

  return (
    <ModulePage>
      <PageHeader
        title={t("list.title")}
        description={answer}
        freshness={asOf ? { asOf, maxAgeDays: NEWS_MAX_DAYS } : undefined}
        source={projects.length > 0 ? { label: t("sourceLabel") } : undefined}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && projects.length === 0 && <EmptyState title={t("empty.title")} />}

      {projects.length > 0 && (
        <PictureCard icon={ChartNoAxesColumn} title={t("v5.stagesTitle")}>
          <ShareBar
            label={t("v5.stagesTitle")}
            parts={[
              { key: "completed", label: stage("completed"), value: counts.completed, text: m.num(counts.completed), tone: "done" },
              { key: "building", label: stage("building"), value: counts.building, text: m.num(counts.building), tone: "main" },
              { key: "stalled", label: stage("stalled"), value: stalled, text: m.num(stalled), color: "var(--ftp-danger)" },
              { key: "planned", label: t("list.planned"), value: counts.planned, text: m.num(counts.planned), tone: "light" },
              { key: "cancelled", label: stage("cancelled"), value: counts.cancelled, text: m.num(counts.cancelled), tone: "stopped" },
            ]}
          />
        </PictureCard>
      )}

      {projects.length > 0 && (
        <section aria-label={t("list.title")} style={{ marginTop: 24 }}>
          {projects.length > FIRST_ROWS && (
            <div style={{ marginBottom: 12 }}>
              <Chips
                label={t("list.statusAria")}
                value={stageFilter}
                onChange={(v) => setStageFilter(v as StageFilter)}
                items={[
                  { value: "all", label: t("list.all"), n: projects.length },
                  { value: "building", label: stage("building"), n: counts.building },
                  { value: "planned", label: t("list.planned"), n: counts.planned },
                  { value: "late", label: t("list.late"), n: late.size + stalled },
                  { value: "completed", label: stage("completed"), n: counts.completed },
                  { value: "cancelled", label: stage("cancelled"), n: counts.cancelled },
                ].filter((x) => x.n > 0).map(({ value, label }) => ({ value, label }))}
              />
            </div>
          )}
          <Rows label={t("list.title")}>
            {shown.map((p) => {
              const budget = budgetNow(p);
              const done = shownProgress(p);
              const facts = [
                kind(kindOf(p)),
                placeOf(p),
                p.scope && p.scope !== "DISTRICT" && p.scope !== "CITY" ? scope(p.scope) : null,
                dateOf(p),
                hasCourtMention(p) ? t("card.court") : null,
              ].filter(Boolean);
              return (
                <Row
                  key={p.id}
                  longTitle
                  media={<CategoryGlyph pick={projectKindGlyph(kindOf(p))} size={36} chip />}
                  title={ownName(p) ?? projectName(p.name)}
                  titleLang={locale === "en" || ownName(p) ? undefined : "en"}
                  sub={
                    <>
                      {facts.join(" · ")}
                      {done !== null && (
                        <span className={s.done}>
                          <span aria-hidden className={s.bar}><span style={{ width: `${done}%` }} /></span>
                          {t("v5.done", { pct: m.num(done) })}
                        </span>
                      )}
                    </>
                  }
                  aside={
                    <span className={css.tags}>
                      {budget !== null && <strong className="ftp-num">{inr(budget)}</strong>}
                      {late.has(p.id) && <Pill tone="warn">{t("list.isLate")}</Pill>}
                      <Pill {...STAGE_PILL[stageOf(p)]}>{stage(stageOf(p))}</Pill>
                    </span>
                  }
                  onOpen={() => setOpenId(p.id)}
                />
              );
            })}
          </Rows>
          {button}
          {noLink > 0 && <p className="ftp-body" style={{ marginTop: 12, maxWidth: "72ch", color: "var(--ftp-text-2)" }}>{t("v5.noLink", { n: noLink })}</p>}
        </section>
      )}

      {counts.planned > 0 && (
        <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a", { n: counts.planned }) }} />
      )}
      <TopicNext locale={locale} state={state} district={district} topic="infrastructure" />

      <AIInsightCard module="infrastructure" district={district} />
      <ModuleNews district={district} state={state} locale={locale} module="infrastructure" />
      <LegalFooter />

      <div style={{ marginTop: 24 }}>
        <PageActions locale={locale} district={district} moduleSlug="infrastructure" shareText={projects.length > 0 ? t.markup("v5.explainer", { district: districtName, total: projects.length, stages, num: (c) => c }) : t("end.share", { district: districtName })} onCsv={projects.length > 0 ? onCsv : undefined} />
      </div>

      <ProjectSheet p={open} points={open ? projectPoints(open, projects) : []} place={open ? placeOf(open) : null} onClose={closeSheet} />
    </ModulePage>
  );
}

export default function InfrastructurePage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("infrastructure")}>
      <InfrastructurePageInner params={params} />
    </ModuleErrorBoundary>
  );
}
