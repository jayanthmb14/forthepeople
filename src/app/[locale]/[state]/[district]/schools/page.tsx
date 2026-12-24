/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  Schools — Layout v4.1 (docs/LAYOUT.md)
// ═══════════════════════════════════════════════════════════════════════
//
//  The question: "Which schools are there, and are there enough teachers?"
//
//  Data: /api/data/schools → `snapshot`: the district's UDISE+ totals
//  (schools, teachers, students for the school year), and `data`: schools
//  listed by name, entered by hand. The names carry no checked counts and
//  no exam results, so a school is one line: name, kind, classes, address.
//
//  Page: header → the answer → 3 figures (UDISE+ only) → the schools by
//  name → colleges and universities → teachers' posts → AI insight.
//
//  Text: page_schools (en/kn/hi). School names are data and stay as published.
"use client";
import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { GraduationCap } from "lucide-react";
import { useDistrictData } from "@/hooks/useDistrictData";
import {
  ModulePage,
  PageHeader,
  Section,
  Card,
  Chips,
  StatTile,
  StatStrip,
  LoadingShell,
  ErrorBlock,
  EmptyState,
} from "@/components/district/ui";
import { Explainer } from "@/components/district/visuals";
import AIInsightCard from "@/components/common/AIInsightCard";
import NoDataCard from "@/components/common/NoDataCard";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import StaffingSection from "@/components/district/daily-services/StaffingSection";
import { SearchBox, MoreButton, matches, mapsUrl, usePlaceName } from "@/components/services-1/kit";
import PageEnd from "@/components/services-1/PageEnd";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { schoolKind, schoolStage, splitSchools, type SchoolKind } from "@/lib/school-kinds";
import type { DistrictSnapshot } from "@/scraper/lib/district-snapshot";
import type { UdiseSnapshotData } from "@/scraper/lib/udise";

const UDISE = { label: "UDISE+", href: "https://udiseplus.gov.in" };

/** One school as the API returns it. */
interface SchoolRow {
  id: string;
  name: string;
  nameLocal?: string | null;
  type: string;
  level: string;
  address?: string | null;
}

/** Schools shown before "Show all". */
const FIRST_SHOWN = 8;
/** Fewer names than this are read faster than searched. */
const FIND_MIN_ROWS = 10;

/** Students per teacher → how it reads. ≤ 20 good, ≤ 30 all right, above 30 crowded. */
function ratioBand(ratio: number): "good" | "ok" | "high" {
  return ratio <= 20 ? "good" : ratio <= 30 ? "ok" : "high";
}
function SchoolsPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_schools");
  const f = useFormat();
  const mt = useModuleText();
  const place = usePlaceName();
  const districtName = useDistrictName(state, district);
  const base = `/${locale}/${state}/${district}`;
  const { data, isLoading, error } = useDistrictData<SchoolRow[]>("schools", district, state);

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [limit, setLimit] = useState(FIRST_SHOWN);

  const bNum = (c: React.ReactNode) => <strong className="ftp-num">{c}</strong>;

  const { schools, colleges } = splitSchools(data?.data ?? []);
  // The district's UDISE+ totals (collector), or null.
  const udise = (data?.snapshot ?? null) as DistrictSnapshot<UdiseSnapshotData> | null;
  const ut = udise?.data.totals ?? null;
  const kindCount = (k: SchoolKind) => schools.filter((s) => schoolKind(s.type) === k).length;
  const kinds = [...new Set(schools.map((s) => schoolKind(s.type)))].filter((k) => k !== null);
  // "Government · Classes 11 and 12", in the reader's language.
  const kindLine = (s: SchoolRow) => {
    const k = schoolKind(s.type);
    const g = schoolStage(s.level);
    return [k && t(`kinds.${k}`), g && t(`stages.${g}`)].filter(Boolean).join(" · ");
  };
  const showFind = schools.length >= FIND_MIN_ROWS;

  // Students and teachers: UDISE+ for the whole district only. The schools
  // listed by name carry no checked counts (Sept 2026 audit), so they are
  // never added up into a district figure.
  const totalStudents = ut ? ut.students : 0;
  const totalTeachers = ut ? ut.teachers : 0;
  const avgRatio = totalTeachers > 0 ? totalStudents / totalTeachers : 0;
  const hasRatio = totalTeachers > 0 && totalStudents > 0;
  const hasAny = schools.length > 0 || colleges.length > 0 || ut !== null;

  // The list.
  const listed = schools
    .filter((s) => typeFilter === "all" || schoolKind(s.type) === typeFilter)
    .filter((s) => matches(query, s.name, s.nameLocal, s.address));
  const shown = listed.slice(0, limit);

  return (
    <ModulePage>
      <PageHeader icon={GraduationCap} title={mt.label("schools")} description={t("description")} backHref={base} source={UDISE} />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && !hasAny && <NoDataCard module="schools" district={district} state={state} />}

      {!isLoading && hasAny && (
        <>
          {/* 1. The answer in one sentence. */}
          <Explainer>
            {ut && udise
              ? t.rich("answer.udise", { n: f.number(ut.schools), district: districtName, year: udise.data.year, b: bNum })
              : schools.length > 0
                ? t.rich("answer.noRatio", { count: schools.length, n: f.number(schools.length), district: districtName, b: bNum })
                : null}
          </Explainer>

          {/* 2. The district's figures (UDISE+); nothing without them. */}
          {ut && (
            <StatStrip cols={3}>
              <StatTile label={t("tiles.students")} value={f.number(totalStudents)} />
              <StatTile label={t("tiles.teachers")} value={f.number(totalTeachers)} />
              {hasRatio && (
                <StatTile label={t("tiles.ratio")} value={t("ratioValue", { n: f.number(Math.round(avgRatio)) })} sub={t(`band.${ratioBand(avgRatio)}`)} countUp={false} />
              )}
            </StatStrip>
          )}

          {/* 3. The schools by name. */}
          {schools.length > 0 && (
            <Section title={t("list.title")}>
              {ut && (
                <p style={{ margin: "0 0 12px", fontSize: 13, lineHeight: 1.55, color: "var(--ftp-text-2)" }}>{t("list.udiseNote")}</p>
              )}
              {showFind && (
                <div style={{ marginBottom: 12 }}>
                  <SearchBox
                    id="schools-search"
                    label={t("list.searchLabel")}
                    placeholder={t("list.searchPlaceholder")}
                    value={query}
                    onChange={(v) => {
                      setQuery(v);
                      setLimit(FIRST_SHOWN);
                    }}
                  />
                </div>
              )}
              {showFind && kinds.length >= 2 && (
                <div style={{ marginBottom: 12 }}>
                  <Chips
                    label={t("list.typeAria")}
                    value={typeFilter}
                    onChange={(v) => {
                      setTypeFilter(v);
                      setLimit(FIRST_SHOWN);
                    }}
                    items={[
                      { value: "all", label: t("list.allTypes"), count: schools.length },
                      ...kinds.map((k) => ({ value: k, label: t(`kinds.${k}`), count: kindCount(k) })),
                    ]}
                  />
                </div>
              )}
              {listed.length === 0 ? (
                <EmptyState title={t("list.noMatch", { query })} body={t("list.noMatchBody")} />
              ) : (
                <>
                  <Card padding={0}>
                    <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                      {shown.map((sc, i) => {
                        const nm = place(sc.name, sc.nameLocal);
                        return (
                          <li
                            key={sc.id}
                            style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 16, padding: "12px 16px", borderTop: i > 0 ? "1px solid var(--ftp-border)" : undefined }}
                          >
                            <span style={{ flex: "1 1 220px", minWidth: 0, overflowWrap: "anywhere" }}>
                              <span lang={nm.lang} style={{ display: "block", fontSize: 16, lineHeight: "24px", fontWeight: 600 }}>{nm.text}</span>
                              <span style={{ display: "block", fontSize: 14, lineHeight: "20px", color: "var(--ftp-text-2)" }}>
                                {[kindLine(sc), sc.address].filter(Boolean).join(" · ")}
                              </span>
                            </span>
                            <a
                              href={mapsUrl([sc.name, sc.address].filter(Boolean).join(", "))}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={t("list.directionsTo", { name: sc.name })}
                              style={{ display: "inline-flex", alignItems: "center", minHeight: 44, fontSize: 14, color: "var(--ftp-brand)" }}
                            >
                              {t("list.directions")}
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </Card>
                  <MoreButton shown={shown.length} total={listed.length} label={t("list.showAll", { n: f.number(listed.length) })} onClick={() => setLimit(listed.length)} />
                </>
              )}
            </Section>
          )}

          {/* 4. Universities and colleges, by name. */}
          {colleges.length > 0 && (
            <Section title={t("colleges.title")}>
              <Card padding={0}>
                <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                  {colleges.map((c, i) => {
                    const nm = place(c.name, c.nameLocal);
                    return (
                      <li key={c.id} lang={nm.lang} style={{ padding: "12px 16px", fontSize: 16, lineHeight: "24px", color: "var(--ftp-text)", borderTop: i > 0 ? "1px solid var(--ftp-border)" : undefined }}>
                        {nm.text}
                      </li>
                    );
                  })}
                </ul>
              </Card>
            </Section>
          )}

          {/* 5. Are the teachers' posts filled? (nothing without rows) */}
          <StaffingSection module="schools" district={district} state={state} />

          <div style={{ marginTop: 24 }}>
            <AIInsightCard module="schools" district={district} />
          </div>
        </>
      )}

      <PageEnd
        ns="page_schools"
        module="schools"
        locale={locale}
        state={state}
        district={district}
        shareText={
          ut && udise ? t("end.shareUdise", { district: districtName, n: f.number(ut.schools), year: udise.data.year }) : t("end.shareNoData", { district: districtName })
        }
      />

    </ModulePage>
  );
}

export default function SchoolsPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("schools")}>
      <SchoolsPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
