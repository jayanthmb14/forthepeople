/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Schools: which schools are there, and are there enough teachers?
//   title and how many schools → students, teachers and one teacher's
//   class (UDISE+ totals for the whole district only) → the schools by name →
//   colleges and universities → teachers' posts → news.
//
// The schools listed by name carry no checked counts and no exam results, so
// a school is one row: name, kind, classes, address; it opens the map.
// School names are data and stay as published.
"use client";
import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { Backpack, BookOpen, GraduationCap, Presentation, School, Search, University, Users, type LucideIcon } from "lucide-react";
import { useDistrictData } from "@/hooks/useDistrictData";
import {
  ModulePage,
  PageHeader,
  Section,
  Chips,
  IconChip,
  PictureCard,
  PrimaryButton,
  StatTile,
  StatStrip,
  LoadingShell,
  ErrorBlock,
  useShowAll,
} from "@/components/district/ui";
import NoDataCard from "@/components/common/NoDataCard";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import StaffingSection from "@/components/district/daily-services/StaffingSection";
import { SearchBox, matches, mapsUrl, usePlaceName } from "@/components/services-1/kit";
import { Row, Rows } from "@/components/services-2/rows";
import { PerTeacher } from "@/components/services-1/pictures";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { schoolKind, schoolStage, splitSchools, type SchoolStage } from "@/lib/school-kinds";
import type { DistrictSnapshot } from "@/scraper/lib/district-snapshot";
import type { UdiseSnapshotData } from "@/scraper/lib/udise";

/** The education ministry's own search, over every school in the country. */
const ALL_SCHOOLS = "https://kys.udiseplus.gov.in/";
const UDISE = { label: "UDISE+", href: "https://udiseplus.gov.in" };

/** Most students for each teacher, by the school law (RTE Act 2009, Schedule): classes 1 to 5, and 6 to 8. */
const PTR_PRIMARY = 30;
const PTR_UPPER = 35;

/** One school as the API returns it. */
interface SchoolRow {
  id: string;
  name: string;
  nameLocal?: string | null;
  type: string;
  level: string;
  address?: string | null;
}

/** The picture of a school: how far its classes go. */
const STAGE_ICON: Record<SchoolStage, LucideIcon> = { primary: Backpack, secondary: BookOpen, higherSecondary: GraduationCap };
const stageIcon = (level: string): LucideIcon => {
  const g = schoolStage(level);
  return g ? STAGE_ICON[g] : School;
};

/** Schools shown before "Show all". */
const FIRST_SHOWN = 8;
/** Fewer names than this are read faster than searched. */
const FIND_MIN_ROWS = 10;

function SchoolsPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_schools");
  const f = useFormat();
  const mt = useModuleText();
  const place = usePlaceName();
  const districtName = useDistrictName(state, district);
  const { data, isLoading, error } = useDistrictData<SchoolRow[]>("schools", district, state);

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const bNum = (c: React.ReactNode) => <strong>{c}</strong>;

  const { schools, colleges } = splitSchools(data?.data ?? []);
  // The district's UDISE+ totals (collector), or null.
  const udise = (data?.snapshot ?? null) as DistrictSnapshot<UdiseSnapshotData> | null;
  const ut = udise?.data.totals ?? null;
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
  const perTeacher = totalTeachers > 0 ? Math.round(totalStudents / totalTeachers) : 0;
  const hasAny = schools.length > 0 || colleges.length > 0 || ut !== null;

  // The list.
  const listed = schools
    .filter((s) => typeFilter === "all" || schoolKind(s.type) === typeFilter)
    .filter((s) => matches(query, s.name, s.nameLocal, s.address));
  const list = useShowAll(listed, FIRST_SHOWN);
  const collegeList = useShowAll(colleges, FIRST_SHOWN);

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("schools")}
        description={
          ut && udise
            ? t.rich("answer.udise", { n: f.number(ut.schools), district: districtName, year: udise.data.year, b: bNum })
            : schools.length > 0
              ? t.rich("answer.noRatio", { count: schools.length, n: f.number(schools.length), district: districtName, b: bNum })
              : t("description")
        }
        source={ut ? { ...UDISE, label: t("sourceChip") } : undefined}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && !hasAny && <NoDataCard module="schools" district={district} state={state} />}

      {!isLoading && hasAny && (
        <>
          {/* The district's figures (UDISE+); nothing without them. */}
          {ut && (
            <StatStrip cols={2}>
              <StatTile icon={Users} label={t("tiles.students")} value={f.number(totalStudents)} />
              <StatTile icon={Presentation} label={t("tiles.teachers")} value={f.number(totalTeachers)} />
            </StatStrip>
          )}
          {perTeacher > 0 && (
            <div style={{ marginTop: 12 }}>
              <PictureCard icon={Users} title={t("class.title")}>
                <PerTeacher students={perTeacher}>{t.rich("class.line", { n: f.number(perTeacher), b: bNum })}</PerTeacher>
              </PictureCard>
            </div>
          )}

          {perTeacher > 0 && (
            <TopicWhy
              locale={locale}
              state={state}
              district={district}
              why={{
                q: t("why.q", { n: f.number(perTeacher) }),
                a: `${t(perTeacher <= PTR_PRIMARY ? "why.good" : perTeacher <= PTR_UPPER ? "why.between" : "why.over")} ${t("why.one")}`,
              }}
            />
          )}

          {/* The schools by name: every one on the government's site, then ours. */}
          {schools.length > 0 && (
            <Section title={t("list.title")}>
              <PrimaryButton icon={Search} href={ALL_SCHOOLS} external>{t("list.searchAll")}</PrimaryButton>
              <p className="ftp-body" style={{ margin: "16px 0 12px", fontWeight: 600 }}>{t("list.here", { n: schools.length })}</p>
              {showFind && (
                <div style={{ marginBottom: 12 }}>
                  <SearchBox
                    id="schools-search"
                    label={t("list.searchLabel")}
                    placeholder={t("list.searchPlaceholder")}
                    value={query}
                    onChange={setQuery}
                  />
                </div>
              )}
              {showFind && kinds.length >= 2 && (
                <div style={{ marginBottom: 12 }}>
                  <Chips
                    label={t("list.typeAria")}
                    value={typeFilter}
                    onChange={setTypeFilter}
                    items={[
                      { value: "all", label: t("list.allTypes") },
                      ...kinds.map((k) => ({ value: k, label: t(`kinds.${k}`) })),
                    ]}
                  />
                </div>
              )}
              {listed.length === 0 ? (
                <p className="ftp-body" role="status">{t("list.noMatch", { query, n: schools.length })}</p>
              ) : (
                <Rows label={t("list.title")}>
                  {list.rows.map((sc) => {
                    const nm = place(sc.name, sc.nameLocal);
                    return (
                      <Row
                        key={sc.id}
                        media={<IconChip icon={stageIcon(sc.level)} size={36} />}
                        title={nm.text}
                        titleLang={nm.lang}
                        sub={[kindLine(sc), sc.address].filter(Boolean).join(" · ")}
                        href={mapsUrl([sc.name, sc.address].filter(Boolean).join(", "))}
                        ariaLabel={t("list.directionsTo", { name: nm.text })}
                      />
                    );
                  })}
                </Rows>
              )}
              {list.button}
            </Section>
          )}

          {/* Universities and colleges, by name. */}
          {colleges.length > 0 && (
            <Section title={t("colleges.title")}>
              <Rows label={t("colleges.title")}>
                {collegeList.rows.map((c) => {
                  const nm = place(c.name, c.nameLocal);
                  return <Row key={c.id} media={<IconChip icon={/universit/i.test(`${c.type} ${c.level} ${c.name}`) ? University : GraduationCap} size={36} />} title={nm.text} titleLang={nm.lang} />;
                })}
              </Rows>
              {collegeList.button}
            </Section>
          )}

          {/* Are the teachers' posts filled? (nothing without rows) */}
          <StaffingSection module="schools" district={district} state={state} />
        </>
      )}

      <TopicNext locale={locale} state={state} district={district} topic="schools" />
      <PageEnd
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
