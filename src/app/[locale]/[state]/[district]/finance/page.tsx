/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Budget — where does the money go?
//
//   header   the answer: how much was given to the district, how much was
//            spent, how much lapsed
//   ring     how much of it was spent, when every part has published it
//   lists    departments, one year at a time (a row opens the full figures,
//            the notes and the source), then sectors, then revenue collected
//
// Amounts are stored in whole rupees and formatted at render (useMoney). A
// stored 0 for spending means "not published yet" (src/lib/money/
// budget-shown.ts): the page says so and never reads it as unspent money.
// Words come from "page_finance"; department names stay as published.
"use client";

import { use, useState } from "react";
import { useTranslations } from "next-intl";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { useBudget, useRevenue, type BudgetAllocation } from "@/hooks/useRealtimeData";
import { Card, Chips, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, Section, useShowAll } from "@/components/district/ui";
import AIInsightCard from "@/components/common/AIInsightCard";
import { Ring } from "@/components/district/visuals";
import { DetailSheet, DetailList } from "@/components/district/DetailSheet";
import NotCollected, { useNotCollected } from "@/components/district/NotCollected";
import ModuleNews from "@/components/district/ModuleNews";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { PageActions } from "@/components/district/page-kit";
import { ActionLink } from "@/components/services-2/kit";
import { Row, Rows } from "@/components/services-2/rows";
import { usePlaceName } from "@/components/services-1/kit";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { useMoney } from "@/components/money/useMoney";
import { downloadCSV } from "@/lib/csv";
import { safeUrl } from "@/components/money/TapCard";
import { budgetTotals, rowsSource } from "@/lib/money/budget-shown";
import { budgetIcon } from "./budget-icon";
import s from "./finance.module.css";

/** 1 crore = 10 million rupees. Amounts in the database are in rupees. */
const CRORE = 10_000_000;

/** An allocation row as the API sends it (the hook type plus the fields it leaves out). */
type AllocationRow = BudgetAllocation & {
  source?: string | null;
  sourceUrl?: string | null;
  remarks?: string | null;
  quarter?: number | null;
  fetchedAt?: string | null;
};
type Fetched = { fetchedAt?: string | null };

const num = (c: React.ReactNode) => <strong className="ftp-num">{c}</strong>;

/** The money given against the biggest in the list; the dark part was spent. */
function MoneyBar({ given, spent, most }: { given: number; spent: number; most: number }) {
  if (given <= 0 || most <= 0) return null;
  return (
    <span aria-hidden className={s.bar}>
      <span className={s.given} style={{ width: `${Math.max(1, (given / most) * 100)}%` }}>
        {spent > 0 && <span className={s.spent} style={{ width: `${Math.min(100, (spent / given) * 100)}%` }} />}
      </span>
    </span>
  );
}

function FinancePageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_finance");
  const mt = useModuleText();
  const f = useFormat();
  const m = useMoney();
  const place = usePlaceName();
  const districtName = useDistrictName(state, district);
  const { missing, why } = useNotCollected("finance", state, district);
  const { data: budget, isLoading, error } = useBudget(district, state);
  const { data: revenue } = useRevenue(district, state);
  const [pickedYear, setPickedYear] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const entries = budget?.data?.entries ?? [];
  const allocations = (budget?.data?.allocations ?? []) as AllocationRow[];
  const collections = revenue?.data?.collections ?? [];

  // Rows arrive newest year first. The totals come from the sector rows; a
  // district with only department rows uses those.
  const year = entries[0]?.fiscalYear ?? allocations[0]?.fiscalYear ?? "";
  const sectors = entries.filter((e) => e.fiscalYear === year).sort((a, b) => b.allocated - a.allocated);
  const latest = allocations.filter((a) => a.fiscalYear === year);
  const totals = budgetTotals(sectors.length > 0 ? sectors : latest);
  const lapsed = latest.reduce((n, a) => n + a.lapsed, 0);

  const years = Array.from(new Set(allocations.map((a) => a.fiscalYear)));
  const deptYear = pickedYear && years.includes(pickedYear) ? pickedYear : years[0];
  const ofYear = allocations.filter((a) => a.fiscalYear === deptYear).sort((a, b) => b.allocated - a.allocated);
  const depts = useShowAll(ofYear, 8);
  const sectorList = useShowAll(sectors, 8);
  const revenueList = useShowAll(collections, 6);
  const open = allocations.find((a) => a.id === openId) ?? null;

  const asOf = ([...entries, ...allocations, ...collections] as Fetched[]).reduce<string | null>((max, r) => (r.fetchedAt && (!max || r.fetchedAt > max) ? r.fetchedAt : max), null);
  const source = rowsSource([...entries, ...allocations]);
  const list = (parts: Array<string | null | undefined | false>) => parts.filter(Boolean).join(" · ");
  /** Common sector names are shown in the reader's language, others as stored. */
  const sectorName = (raw: string) => (t.has(`sectorNames.${raw}`) ? t(`sectorNames.${raw}`) : raw);
  const monthName = (month: number) => f.date(new Date(Date.UTC(2024, month - 1, 15)), { month: "long" });
  const money = (r: { allocated: number; spent: number; lapsed?: number }) =>
    list([
      r.allocated > 0 && t("row.given", { amount: m.short(r.allocated, 1) }),
      r.spent > 0 ? t("row.spent", { amount: m.short(r.spent, 1) }) : t("row.notPublished"),
      (r.lapsed ?? 0) > 0 && t("row.lapsed", { amount: m.short(r.lapsed, 1) }),
    ]);
  const share = (r: { allocated: number; spent: number }) => (r.spent > 0 && r.allocated > 0 ? t("row.share", { pct: m.pct(r.spent / r.allocated) }) : undefined);

  const legend = (rows: { spent: number }[]) =>
    rows.some((r) => r.spent > 0) && (
      <ul className={s.legend}>
        <li><span aria-hidden className={s.swatch} style={{ background: "color-mix(in srgb, var(--hue) 45%, var(--hue-pop))" }} />{t("sheet.allocated")}</li>
        <li><span aria-hidden className={s.swatch} style={{ background: "var(--hue-deep)" }} />{t("sheet.spent")}</li>
      </ul>
    );
  const mostRevenue = Math.max(0, ...collections.map((c) => c.amount));

  const values = { num, district: districtName, year, given: m.short(totals.given, 0), spent: m.short(totals.spent, 0) };
  const answer =
    totals.given > 0 ? (
      <>
        {totals.published === totals.rows
          ? t.rich("answer.spent", { ...values, pct: f.number(Math.round((totals.spent / totals.given) * 100)) })
          : t.rich("answer.given", values)}
        {totals.published > 0 && totals.published < totals.rows && <> {t("answer.partly", { n: f.number(totals.published), total: f.number(totals.rows) })}</>}
        {lapsed > 0 && <> {t("answer.lapsed", { amount: m.short(lapsed, 1) })}</>}
      </>
    ) : missing ? (
      why
    ) : undefined;
  // The same answer for the share sheet, with the publisher when there is one.
  const shareText =
    totals.given > 0
      ? `${t.markup(totals.published === totals.rows ? "answer.spent" : "answer.given", { ...values, num: (c) => c, pct: f.number(Math.round((totals.spent / totals.given) * 100)) })}${source && source !== "mixed" ? ` (${source.label})` : ""}`
      : t("share", { district: districtName });
  const any = entries.length + allocations.length + collections.length > 0;
  const cr = (rupees: number) => (rupees > 0 ? (rupees / CRORE).toFixed(2) : null);
  // Departments when we have them, else the sectors the page lists. A figure that is not published stays empty.
  const csv: Record<string, string | null | undefined>[] =
    allocations.length > 0
      ? allocations.map((a) => ({ fiscal_year: a.fiscalYear, department: a.department, allocated_cr: cr(a.allocated), spent_cr: cr(a.spent), lapsed_cr: cr(a.lapsed), source: a.source }))
      : entries.map((e) => ({ fiscal_year: e.fiscalYear, sector: e.sector, allocated_cr: cr(e.allocated), spent_cr: cr(e.spent), source: e.source }));

  return (
    <ModulePage>
      <PageHeader
        about={missing ? null : undefined}
        title={mt.label("finance")}
        description={answer}
        freshness={asOf ? { asOf } : undefined}
        source={source === "mixed" ? { label: t("sourceMixed") } : source ?? undefined}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}

      {missing && !any && <NotCollected topic="finance" state={state} district={district} />}

      {totals.given > 0 && totals.published === totals.rows && (
        <Card>
          <Ring beside pct={(totals.spent / totals.given) * 100} label={t("spentShare", { year })} />
        </Card>
      )}

      {totals.given > 0 && totals.published === 0 && (
        <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.noneQ"), a: t("why.noneA") }} />
      )}
      {(lapsed > 0 || (totals.published === totals.rows && totals.spent < totals.given)) && (
        <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />
      )}

      {allocations.length > 0 && (
        <Section title={years.length > 1 ? t("depts") : t("deptsIn", { year: deptYear })}>
          {years.length > 1 && (
            <div style={{ marginBottom: 12 }}>
              <Chips label={t("pickYear")} value={deptYear} onChange={setPickedYear} items={years.map((y) => ({ value: y, label: t("fy", { year: y }) }))} />
            </div>
          )}
          {legend(ofYear)}
          <Rows label={t("depts")}>
            {depts.rows.map((a) => {
              const name = place(a.department, a.departmentLocal);
              return (
                <Row
                  key={a.id}
                  media={<IconChip icon={budgetIcon(a.department)} size={36} />}
                  title={name.text}
                  titleLang={name.lang}
                  sub={<>{money(a)}<MoneyBar given={a.allocated} spent={a.spent} most={ofYear[0].allocated} /></>}
                  aside={share(a)}
                  onOpen={() => setOpenId(a.id)}
                />
              );
            })}
          </Rows>
          {depts.button}
        </Section>
      )}

      {sectors.length > 0 && (
        <Section title={t("sectors", { year })}>
          {legend(sectors)}
          <Rows label={t("sectors", { year })}>
            {sectorList.rows.map((e) => (
              <Row
                key={e.id}
                media={<IconChip icon={budgetIcon(e.sector)} size={36} />}
                title={sectorName(e.sector)}
                sub={<>{money(e)}<MoneyBar given={e.allocated} spent={e.spent} most={sectors[0].allocated} /></>}
                aside={share(e)}
              />
            ))}
          </Rows>
          {sectorList.button}
        </Section>
      )}

      {collections.length > 0 && (
        <Section title={t("revenue.title")}>
          <Rows label={t("revenue.title")}>
            {revenueList.rows.map((c) => (
              <Row
                key={c.id}
                media={<IconChip icon={budgetIcon(c.category)} size={36} />}
                title={c.category}
                sub={
                  <>
                    {list([`${monthName(c.month)}, ${t("fy", { year: c.fiscalYear })}`, c.target ? t("revenue.target", { amount: m.short(c.target, 1) }) : null, c.source])}
                    <MoneyBar given={c.amount} spent={0} most={mostRevenue} />
                  </>
                }
                aside={c.amount > 0 ? m.short(c.amount, 1) : undefined}
              />
            ))}
          </Rows>
          {revenueList.button}
        </Section>
      )}

      {any && (
        <div style={{ marginTop: 24 }}>
          <AIInsightCard module="budget" district={district} />
        </div>
      )}
      {!isLoading && (
        <>
          <TopicNext locale={locale} state={state} district={district} topic="finance" />
          <ModuleNews district={district} state={state} locale={locale} module="budget" />
          <div style={{ marginTop: 32 }}>
            <PageActions
              locale={locale}
              district={district}
              moduleSlug="finance"
              shareText={shareText}
              compare={any}
              onCsv={csv.length > 0 ? () => downloadCSV(csv, `${district}-budget.csv`) : undefined}
            />
          </div>
        </>
      )}

      <DetailSheet
        open={open !== null}
        onClose={() => setOpenId(null)}
        icon={open ? budgetIcon(open.department) : undefined}
        title={open ? place(open.department, open.departmentLocal).text : ""}
        titleLang={open ? place(open.department, open.departmentLocal).lang : undefined}
        subtitle={open ? t("fy", { year: open.fiscalYear }) : undefined}
        footer={open && safeUrl(open.sourceUrl) ? <ActionLink href={safeUrl(open.sourceUrl)!} primary newTab>{t("sheet.openSource")}</ActionLink> : undefined}
      >
        {open && (
          <DetailList
            rows={[
              { label: t("sheet.allocated"), value: open.allocated > 0 ? m.short(open.allocated, 2) : null },
              { label: t("sheet.released"), value: open.released > 0 ? m.short(open.released, 2) : null },
              { label: t("sheet.spent"), value: open.spent > 0 ? list([m.short(open.spent, 2), share(open)]) : t("sheet.notPublished") },
              { label: t("sheet.lapsed"), value: open.lapsed > 0 ? m.short(open.lapsed, 2) : null },
              { label: t("sheet.category"), value: open.category || null },
              { label: t("sheet.scheme"), value: open.scheme || null },
              { label: t("sheet.period"), value: open.quarter ? t("sheet.quarter", { n: open.quarter }) : null },
              { label: t("sheet.remarks"), value: open.remarks || null, lang: "en" },
              { label: t("sheet.source"), value: open.source || null },
              { label: t("sheet.asOf"), value: open.fetchedAt ? f.date(open.fetchedAt, { day: "numeric", month: "short", year: "numeric" }) : null },
            ]}
          />
        )}
      </DetailSheet>
    </ModulePage>
  );
}

export default function FinancePage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("finance")}>
      <FinancePageInner params={params} />
    </ModuleErrorBoundary>
  );
}
