/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// /compare?a=mandya&b=mysuru — "How does my district compare with another?"
// Two pickers, the answer in one sentence (population) and one table. A row
// is shown when at least one district has the figure; the other side then
// says "Not available". What each figure means is in a closed list below.
//
// ?module=<slug> comes from a topic page: the table scrolls to that topic's
// group, or a note says it is not compared, and the two links at the end open
// that topic for each district. Without `b`, B is the first other district.
// Every figure is the number the district pages show (_count, budget rows,
// the latest weather reading). Text: "page_compare".
import { useRouter } from "next/navigation";
import { Fragment, Suspense, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { LoadingShell, ErrorBlock, ModulePage, Toolbar, ToolbarButton } from "@/components/district/ui";
import SiteHeader from "@/components/site/SiteHeader";
import siteStyles from "@/components/site/site.module.css";
import { INDIA_STATES } from "@/lib/constants/districts";
import { SIDEBAR_MODULES } from "@/lib/constants/sidebar-modules";
import { useOverview, useBudget, useWeather } from "@/hooks/useRealtimeData";
import { useUrlQuery } from "@/hooks/useUrlQuery";
import { useFormat, useModuleText, usePlaceText } from "@/i18n/client";
import { placeName } from "@/i18n/place-name";
import { groupForModule, latestBudget, shownRows, type CompareGroup, type MetricRow } from "./compare-rows";
import styles from "./compare.module.css";

const DISTRICTS = INDIA_STATES.flatMap((state) => state.districts.filter((d) => d.active).map((district) => ({ state, district })));
const find = (slug: string) => DISTRICTS.find((x) => x.district.slug === slug);
const groupId = (g: CompareGroup) => `compare-${g}`;

function Picker({ label, value, locale, onChange }: { label: string; value: string; locale: string; onChange: (slug: string) => void }) {
  const place = usePlaceText();
  return (
    <label className={siteStyles.field}>
      <span className={siteStyles.label}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="ftp-input">
        {DISTRICTS.map(({ state, district }) => (
          <option key={district.slug} value={district.slug}>
            {placeName(district, locale)}, {place.state(state.slug, state.name)}
          </option>
        ))}
      </select>
    </label>
  );
}

function CompareContent({ locale }: { locale: string }) {
  const query = useUrlQuery();
  const router = useRouter();
  const t = useTranslations("page_compare");
  const mt = useModuleText();
  const { number, date, time } = useFormat();

  const askedA = query.get("a");
  const slugA = askedA && find(askedA) ? askedA : DISTRICTS[0].district.slug;
  const askedB = query.get("b");
  const slugB = askedB && find(askedB) ? askedB : DISTRICTS.find((x) => x.district.slug !== slugA)!.district.slug;
  // Only a real topic: it is also used to build the links at the end.
  const fromModule = SIDEBAR_MODULES.find((m) => m.slug === query.get("module"))?.slug ?? null;
  const focus = fromModule ? groupForModule(fromModule) : null;

  const sideA = find(slugA)!;
  const sideB = find(slugB)!;
  const nameA = placeName(sideA.district, locale);
  const nameB = placeName(sideB.district, locale);

  const overviewA = useOverview(slugA, sideA.state.slug);
  const overviewB = useOverview(slugB, sideB.state.slug);
  const budgetA = useBudget(slugA, sideA.state.slug);
  const budgetB = useBudget(slugB, sideB.state.slug);
  const weatherA = useWeather(slugA, sideA.state.slug);
  const weatherB = useWeather(slugB, sideB.state.slug);

  const a = overviewA.data?.data;
  const b = overviewB.data?.data;
  const budA = latestBudget(budgetA.data?.data?.entries);
  const budB = latestBudget(budgetB.data?.data?.entries);
  const wA = weatherA.data?.data?.[0];
  const wB = weatherB.data?.data?.[0];
  const ready = !!a && !!b;
  const loading = overviewA.isLoading || overviewB.isLoading;
  const allLoaded = ready && !budgetA.isLoading && !budgetB.isLoading && !weatherA.isLoading && !weatherB.isLoading;

  const whole = (n: number) => number(n);
  const oneDp = (n: number) => number(n, { maximumFractionDigits: 1 });
  const pct = (n: number) => `${oneDp(n)}%`;
  const crore = (n: number) => number(Math.round(n / 1e7));
  const readOn = (iso: string | undefined) => (iso ? `${date(iso, { day: "numeric", month: "short" })}, ${time(iso, { hour: "numeric", minute: "2-digit" })}` : null);

  const fy =
    budA && budB && budA.year !== budB.year
      ? t("fyTwo", { a: budA.year, b: budB.year })
      : budA || budB
        ? t("fyOne", { year: (budA ?? budB)!.year })
        : null;

  const groups: { key: CompareGroup; title: string; rows: MetricRow[] }[] = !ready
    ? []
    : [
        {
          key: "people" as const,
          title: t("group_people"),
          rows: shownRows([
            { key: "population", a: a.population, b: b.population, show: whole },
            { key: "density", a: a.density, b: b.density, show: whole },
            { key: "literacy", a: a.literacy, b: b.literacy, show: pct },
            { key: "sexRatio", a: a.sexRatio, b: b.sexRatio, show: whole },
          ]),
        },
        {
          key: "place" as const,
          title: t("group_place"),
          rows: shownRows([
            { key: "area", a: a.area, b: b.area, show: whole },
            // The stored count only, never the number of rows we happen to hold.
            { key: "taluks", a: a.talukCount, b: b.talukCount, show: whole },
            { key: "schools", a: a._count?.schools, b: b._count?.schools, show: whole },
            { key: "police", a: a._count?.policeStations, b: b._count?.policeStations, show: whole },
            { key: "projects", a: a._count?.infraProjects, b: b._count?.infraProjects, show: whole },
            { key: "schemes", a: a._count?.schemes, b: b._count?.schemes, show: whole },
          ]),
        },
        {
          key: "finance" as const,
          title: `${t("group_finance")}${fy ? `, ${fy}` : ""}`,
          rows: shownRows([
            { key: "budget", a: budA?.total, b: budB?.total, show: crore },
            { key: "spent", a: budA?.spent, b: budB?.spent, show: crore },
            { key: "utilisation", a: budA?.usedPct, b: budB?.usedPct, show: pct },
          ]),
        },
        {
          key: "weather" as const,
          title: t("group_weather"),
          rows: shownRows(
            [
              { key: "temperature", a: wA?.temperature, b: wB?.temperature, show: oneDp },
              { key: "humidity", a: wA?.humidity, b: wB?.humidity, show: whole },
              { key: "rainfall", a: wA?.rainfall, b: wB?.rainfall, show: oneDp },
            ],
            { zeroIsAFigure: true },
          ),
        },
      ].filter((g) => g.rows.length > 0);

  const focusShown = !!focus && groups.some((g) => g.key === focus);

  // Scroll to the asked topic once its group is on the page.
  const scrolledFor = useRef<string | null>(null);
  useEffect(() => {
    if (!focus || !focusShown || !allLoaded || scrolledFor.current === focus) return;
    scrolledFor.current = focus;
    document.getElementById(groupId(focus))?.scrollIntoView({ block: "start" });
  }, [focus, focusShown, allLoaded]);

  function choose(nextA: string, nextB: string) {
    const url = new URLSearchParams({ a: nextA, b: nextB });
    if (fromModule) url.set("module", fromModule);
    router.replace(`/${locale}/compare?${url}`);
  }

  /** The answer: how the two populations compare (Census 2011). */
  function answer(): React.ReactNode {
    const pA = a?.population;
    const pB = b?.population;
    if (!pA || !pB) return t("description");
    const [big, small, popBig, popSmall] = pA >= pB ? [nameA, nameB, pA, pB] : [nameB, nameA, pB, pA];
    const ratio = popBig / popSmall;
    return ratio < 1.05
      ? t("popSame", { nameA, nameB, popA: number(pA), popB: number(pB) })
      : t("popRatio", { big, small, ratio: oneDp(ratio), popBig: number(popBig), popSmall: number(popSmall) });
  }

  const cell = (row: MetricRow, side: "a" | "b") => {
    const v = row[side];
    return typeof v === "number" ? row.show(v) : <span className={styles.none}>{t("na")}</span>;
  };
  const topic = fromModule && fromModule !== "overview" ? fromModule : null;

  return (
    <main id="main-content" tabIndex={-1}>
      <ModulePage>
        <SiteHeader title={t("title")} description={answer()} meta={ready ? t("legendNote") : undefined} />

        <div className={`${siteStyles.fields} ${styles.pickers}`}>
          <Picker label={t("districtA")} value={slugA} locale={locale} onChange={(s) => choose(s, slugB)} />
          <Picker label={t("districtB")} value={slugB} locale={locale} onChange={(s) => choose(slugA, s)} />
        </div>

        {allLoaded && fromModule && !focusShown && (
          <p role="note" className="ftp-body" style={{ marginBottom: 16 }}>
            {focus === "finance" || focus === "weather" ? t(`noFigures_${focus}`) : t("notInCompare", { module: mt.label(fromModule) })}
          </p>
        )}

        {loading ? (
          <LoadingShell rows={6} />
        ) : !ready ? (
          <ErrorBlock
            onRetry={() => {
              overviewA.refetch();
              overviewB.refetch();
            }}
          />
        ) : (
          <>
            <div className={`ftp-card ${styles.box}`}>
              <table className={styles.table}>
                <caption className="sr-only">{t("title")}</caption>
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="sr-only">{t("figure")}</span>
                    </th>
                    <th scope="col">{nameA}</th>
                    <th scope="col">{nameB}</th>
                  </tr>
                </thead>
                {groups.map((g) => (
                  <tbody key={g.key}>
                    <tr id={groupId(g.key)}>
                      <th scope="rowgroup" colSpan={3} className={styles.group}>{g.title}</th>
                    </tr>
                    {g.rows.map((r) => (
                      <tr key={r.key}>
                        <th scope="row">{t(`m_${r.key}`)}</th>
                        <td>{cell(r, "a")}</td>
                        <td>{cell(r, "b")}</td>
                      </tr>
                    ))}
                    {g.key === "weather" && (
                      <tr>
                        <th scope="row">{t("m_recorded")}</th>
                        <td className={styles.when}>{readOn(wA?.recordedAt) ?? t("na")}</td>
                        <td className={styles.when}>{readOn(wB?.recordedAt) ?? t("na")}</td>
                      </tr>
                    )}
                  </tbody>
                ))}
              </table>
            </div>

            <details className="ftp-fold" style={{ marginTop: 12 }}>
              <summary>{t("helpTitle")}</summary>
              <dl className={styles.help}>
                {groups.flatMap((g) => g.rows).map((r) => (
                  <Fragment key={r.key}>
                    <dt>{t(`m_${r.key}`)}</dt>
                    <dd>{t(`help_${r.key}`)}</dd>
                  </Fragment>
                ))}
              </dl>
            </details>

            <Toolbar label={t("openLabel")}>
              {[
                { side: sideA, name: nameA },
                { side: sideB, name: nameB },
              ].map(({ side, name }) => (
                <ToolbarButton key={side.district.slug} href={`/${locale}/${side.state.slug}/${side.district.slug}${topic ? `/${topic}` : ""}`}>
                  {topic ? t("openModule", { name, module: mt.label(topic) }) : t("openDashboard", { name })}
                </ToolbarButton>
              ))}
            </Toolbar>
          </>
        )}
      </ModulePage>
    </main>
  );
}

export default function CompareClient({ locale }: { locale: string }) {
  return (
    <Suspense
      fallback={
        <ModulePage>
          <LoadingShell rows={6} />
        </ModulePage>
      }
    >
      <CompareContent locale={locale} />
    </Suspense>
  );
}
