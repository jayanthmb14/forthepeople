/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Exams & jobs: which government exams can I apply for, and when?
//   title, how many are open and the next date → "Coming up"
//   (confirmed exams as cards, soonest first) → "The exam is over" (held, and
//   what comes next) → "We do not have the next date" → closed lists: exams only serving government staff can take (never
//   counted as open), exams whose dates we could not confirm, finished ones →
//   government posts filled in the district → why some have no dates → next
//   step, news, share. A card or row opens the exam in a sheet: its dates, who can apply, news, sources and the official links.
//
// Honesty: an exam shows as open, or with "in 12 days", only when its dates
// were re-checked in the last 30 days AND trace to an official link
// (examConfirmation in community/examTimeline.ts). Everything else is listed
// by name only. Fees and qualifications stay as published; an exam's everyday
// name (lib/exams/plain-names.ts) stands above its published title.
"use client";

import { use, useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle, Banknote, BriefcaseBusiness, Cake, CalendarClock, CalendarX, CircleCheckBig, CircleHelp, GraduationCap, IdCard, ListChecks, MapPin, Megaphone, NotebookPen,
  SquarePen, Trophy, UsersRound, Wallet, type LucideIcon,
} from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import NoDataCard from "@/components/common/NoDataCard";
import { Card, CardGrid, IconChip, ModulePage, PageHeader, Section, Pill, LoadingShell, ErrorBlock, AsOfText, SourcePill, useShowAll } from "@/components/district/ui";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { LevelTitle, TapPicture } from "@/components/district/pictures";
import { Ring } from "@/components/district/visuals";
import { CalmNote } from "@/components/district/calm-parts";
import { cleanText, useNow, withScheme } from "@/components/community/pageTools";
import {
  CONFIRM_DAYS, canApply, examConfirmation, examPhase, examSteps, nextExamStep, pendingSteps,
  type ExamConfirmation, type ExamPhase, type ExamStep,
} from "@/components/community/examTimeline";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { ActionLink, SheetBlock, SheetNote, SheetSmall, hostOf } from "@/components/services-2/kit";
import { CARD_COLS, Lines } from "@/components/services-2/cards";
import { examIcon, officeIcon } from "@/components/services-2/kind-icons";
import { Row, RowFold, Rows } from "@/components/services-2/rows";
import { isServingStaffOnly, plainExamKey } from "@/lib/exams/plain-names";
import type { HeldRound } from "@/lib/exams/hand-read";
import { useDistrictData } from "@/hooks/useDistrictData";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";

// ── Types ─────────────────────────────────────────────────
interface GovernmentExam {
  id: string;
  level: string;
  title: string;
  department: string;
  vacancies: number | null;
  qualification: string | null;
  ageLimit: string | null;
  applicationFee: string | null;
  selectionProcess: string | null;
  payScale: string | null;
  applyUrl: string | null;
  notificationUrl: string | null;
  syllabusUrl: string | null;
  status: string;
  announcedDate: string | null;
  startDate: string | null;
  endDate: string | null;
  admitCardDate: string | null;
  examDate: string | null;
  resultDate: string | null;
  shortName?: string | null;
  organizingBody?: string | null;
  category?: string | null;
  scope?: string | null;
  notificationDate?: string | null;
  sourceUrls?: string[] | null;
  lastVerifiedAt?: string | null;
  needsVerification?: boolean | null;
  updatedAt?: string | null;
  /** The exam or its first round, once held (lib/exams/hand-read.ts). */
  held?: HeldRound | null;
}

interface DepartmentStaffing {
  id: string;
  module: string;
  department: string;
  roleName: string;
  sanctionedPosts: number;
  workingStrength: number;
  vacantPosts: number;
  asOfDate: string;
  sourceUrl: string | null;
}

interface ExamsResponse {
  stateExams: GovernmentExam[];
  districtExams: GovernmentExam[];
  staffing: DepartmentStaffing[];
}

interface ExamNewsItem {
  id: string;
  title: string;
  url: string;
  publisher: string | null;
  source: string;
  publishedAt: string;
  lang?: string;
}

/** One exam with everything the page works out about it (once per render). */
interface ExamView {
  exam: GovernmentExam;
  phase: ExamPhase;
  next: ExamStep | null;
  /** Are the dates re-checked (≤ 30 days) and backed by an official link? */
  confirm: ExamConfirmation;
  /** An everyday name, else the board's short name, else the title. */
  name: string;
  /** The published title, when `name` is not already it. */
  official: string | null;
  /** Only people already in government service can take it. */
  staffOnly: boolean;
}

/** Who can apply: the whole country, this state, or this district. */
function examReach(e: GovernmentExam): "national" | "state" | "district" {
  if (e.level === "district") return "district";
  if (e.level === "state" || (e.scope ?? "").toUpperCase() === "STATE") return "state";
  return "national";
}

/** The newest date in a list (ISO strings compare in time order). */
function newest(dates: Array<string | null | undefined>): string | null {
  let best: string | null = null;
  for (const d of dates) if (d && (!best || d > best)) best = d;
  return best;
}

/** The last date the exam reached, for sorting finished exams newest first. */
function lastKnownDate(e: GovernmentExam): string {
  return newest([e.resultDate, e.examDate, e.admitCardDate, e.endDate, e.startDate, e.notificationDate, e.announcedDate]) ?? "";
}

/** The line icon of each date in an exam's life. */
const STEP_ICON: Record<ExamStep["key"], LucideIcon> = {
  notification: Megaphone,
  applyOpen: SquarePen,
  lastDate: CalendarX,
  admitCard: IdCard,
  exam: NotebookPen,
  result: Trophy,
};

/** "exam" is the main exam once a first round has been held. */
const stepName = (e: GovernmentExam, key: ExamStep["key"]) => (key === "exam" && e.held?.firstRound ? "mainExam" : key);

/** "15 Nov 2026", "5 Dec 2026 – 6 Dec 2026": the days an exam was held. */
function useHeldDays() {
  const f = useFormat();
  const day = (d: string) => f.date(d, { day: "numeric", month: "short", year: "numeric" });
  return (e: GovernmentExam) => (e.held ? [...new Set([e.held.from, e.held.to])].map(day).join(" – ") : e.examDate ? day(e.examDate) : null);
}

/** Cards or rows before "Show all". */
const FIRST_SHOWN = 6;

const iconOf = (e: GovernmentExam) => examIcon(e.title, e.organizingBody ?? e.department);

// ── The sheet ─────────────────────────────────────────────

/** The announced dates in order, then the steps with no date in one line. */
function ExamDates({ exam, now, relative }: { exam: GovernmentExam; now: number; relative: boolean }) {
  const t = useTranslations("page_exams");
  const f = useFormat();
  const days = useHeldDays();
  const firstRound = exam.held?.firstRound ?? false;
  const steps = examSteps(exam, now);
  const open = pendingSteps(steps, Boolean(exam.held));
  const when = (s: ExamStep) => (s.state === "done" ? t("stepper.done") : relative ? t("stepper.when", { n: s.days ?? 0 }) : null);
  return (
    <>
      <DetailList
        rows={steps
          .flatMap((s) => {
            const round = firstRound && s.key === "exam" ? [{ icon: NotebookPen, label: t("stepper.firstRound"), value: [days(exam), t("stepper.done")].join(" · ") }] : [];
            if (!s.date) return round;
            const held = s.key === "exam" && !firstRound && s.state === "done";
            const date = held ? days(exam) : f.date(s.date, { day: "numeric", month: "short", year: "numeric" });
            return [...round, { icon: STEP_ICON[s.key], label: t(`stepper.${stepName(exam, s.key)}`), value: [date, when(s)].filter(Boolean).join(" · ") }];
          })}
      />
      {open.length > 0 && <SheetSmall>{t("stepper.tbaList", { steps: open.map((s) => t(`stepper.${stepName(exam, s.key)}`)).join(", ") })}</SheetSmall>}
    </>
  );
}

/** Everything about one exam. */
function ExamSheet({
  view,
  now,
  news,
  newsLoading,
  newsError,
  onClose,
}: {
  view: ExamView;
  now: number;
  news: ExamNewsItem[];
  newsLoading: boolean;
  newsError: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("page_exams");
  const f = useFormat();
  const e = view.exam;
  const { confirmed, officialUrl, checkedDays } = view.confirm;
  const active = view.phase !== "done";
  const sources = (Array.isArray(e.sourceUrls) ? e.sourceUrls : []).filter((u) => typeof u === "string" && u).slice(0, 3).map(withScheme);
  const applyUrl = e.applyUrl && confirmed && !view.staffOnly && canApply(e, now) ? withScheme(e.applyUrl) : null;

  return (
    <DetailSheet
      open
      onClose={onClose}
      icon={iconOf(e)}
      title={view.name}
      subtitle={[view.official, e.organizingBody ?? e.department].filter(Boolean).join(" · ")}
      footer={
        applyUrl || e.notificationUrl || e.syllabusUrl ? (
          <>
            {applyUrl && <ActionLink href={applyUrl} primary newTab>{t("applyNow")}</ActionLink>}
            {e.notificationUrl && (
              <ActionLink href={withScheme(e.notificationUrl)} newTab>{officialUrl === e.notificationUrl ? t("notification") : t("v5.noticeLink")}</ActionLink>
            )}
            {e.syllabusUrl && <ActionLink href={withScheme(e.syllabusUrl)} newTab>{t("syllabus")}</ActionLink>}
          </>
        ) : undefined
      }
    >
      {view.staffOnly && <CalmNote tone="warn" icon={BriefcaseBusiness}><strong>{t("staffOnly.title")}.</strong> {t("staffOnly.note")}</CalmNote>}
      {confirmed && view.next && (
        <SheetNote>{t(`countdown.${stepName(e, view.next.key)}`, { name: view.name, when: t("whenLower", { n: view.next.days ?? 0 }) })}</SheetNote>
      )}
      {!confirmed && active && officialUrl && (
        <CalmNote tone="warn" icon={AlertTriangle}>
          <strong>{t("v5.notConfirmed")}.</strong> {t("v5.datesAsStored")}{" "}
          {checkedDays === null ? t("v5.neverChecked") : t("v5.checked", { n: checkedDays })}
        </CalmNote>
      )}

      {/* A date is shown only when it can be traced to an official notice. */}
      <SheetBlock title={t("sheet.dates")}>
        {officialUrl ? (
          <>
            <ExamDates exam={e} now={now} relative={confirmed} />
            <p className="ftp-label" style={{ fontWeight: 400 }} suppressHydrationWarning>
              {e.lastVerifiedAt ? t("sheet.datesFrom", { host: hostOf(withScheme(officialUrl)), when: f.ago(e.lastVerifiedAt) }) : t("sheet.datesFromOnly", { host: hostOf(withScheme(officialUrl)) })}{" "}
              <SourcePill label={t("sheet.openSource")} href={withScheme(officialUrl)} />
            </p>
          </>
        ) : (
          <CalmNote tone="warn" icon={AlertTriangle}>{t("sheet.datesHidden")}</CalmNote>
        )}
      </SheetBlock>

      <SheetBlock title={t("sheet.facts")}>
        <DetailList
          rows={[
            { icon: UsersRound, label: t("facts.vacancies"), value: confirmed && e.vacancies ? f.number(e.vacancies) : null },
            { icon: GraduationCap, label: t("facts.qualification"), value: e.qualification },
            { icon: Cake, label: t("facts.ageLimit"), value: view.staffOnly ? null : e.ageLimit },
            { icon: Banknote, label: t("facts.fee"), value: e.applicationFee },
            { icon: Wallet, label: t("facts.pay"), value: e.payScale },
            { icon: ListChecks, label: t("facts.selection"), value: e.selectionProcess },
            { icon: MapPin, label: t("facts.reach"), value: view.staffOnly ? t("staffOnly.title") : t(`reach.${examReach(e)}`) },
          ]}
        />
      </SheetBlock>

      <SheetBlock title={t("sheet.news")}>
        {newsLoading ? (
          <LoadingShell rows={2} />
        ) : newsError || news.length === 0 ? (
          <p className="ftp-body">{newsError ? t("sheet.newsError") : t("sheet.noNews")}</p>
        ) : (
          <Rows label={t("sheet.news")}>
            {news.map((n) => (
              <Row
                key={n.id}
                href={n.url}
                title={cleanText(n.title)}
                titleLang={n.lang}
                sub={<span suppressHydrationWarning>{t("newsMeta", { publisher: n.publisher ?? n.source, when: f.ago(n.publishedAt) })}</span>}
              />
            ))}
          </Rows>
        )}
      </SheetBlock>

      {sources.length > 0 && (
        <SheetBlock title={t("sheet.source")}>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 4 }}>
            {sources.map((u) => (
              <li key={u}><SourcePill label={hostOf(u)} href={u} /></li>
            ))}
          </ul>
        </SheetBlock>
      )}
      <SheetSmall>{t("sheet.checkOfficial")}</SheetSmall>
    </DetailSheet>
  );
}

// ── The page ──────────────────────────────────────────────

function ExamsPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_exams");
  const f = useFormat();
  const mt = useModuleText();
  const now = useNow();
  const districtName = useDistrictName(state, district);
  const { data: apiResponse, isLoading, error } = useDistrictData<ExamsResponse>("exams", district, state);
  const examsData = apiResponse?.data;
  const [selected, setSelected] = useState<ExamView | null>(null);
  const heldDays = useHeldDays();
  const close = useCallback(() => setSelected(null), []);

  // Headlines that mention each exam: fetched only once someone opens an exam.
  const newsQ = useDistrictData<{ byExam: Record<string, ExamNewsItem[]> }>("exam-news", district, state, {
    enabled: Boolean(selected),
    staleTime: 30 * 60_000,
  });

  // An exam can come back in both lists (state-wide and district); show it once.
  const allExams = examsData
    ? Array.from(new Map([...(examsData.stateExams ?? []), ...(examsData.districtExams ?? [])].map((e) => [e.id, e])).values())
    : [];
  const views: ExamView[] = allExams.map((exam) => {
    const plain = plainExamKey(exam);
    return {
      exam,
      phase: examPhase(exam, now),
      next: nextExamStep(exam, now),
      confirm: examConfirmation(exam, now),
      name: plain ? t(`names.${plain}`) : exam.title,
      official: plain ? exam.title : null,
      staffOnly: isServingStaffOnly(exam),
    };
  });
  const byName = (a: ExamView, b: ExamView) => a.name.localeCompare(b.name);

  // Only CONFIRMED exams the public can take can be "coming up" or "open".
  const running = views.filter((v) => v.phase !== "done");
  const staffOnly = running.filter((v) => v.staffOnly).sort(byName);
  const active = running.filter((v) => !v.staffOnly);
  const confirmed = active.filter((v) => v.confirm.confirmed);
  const comingUp = confirmed.filter((v) => v.next).sort((a, b) => (a.next?.days ?? 0) - (b.next?.days ?? 0) || byName(a, b));
  const noNext = confirmed.filter((v) => !v.next).sort(byName);
  const over = noNext.filter((v) => v.exam.held || v.phase === "resultWait");
  const waiting = noNext.filter((v) => !over.includes(v));
  const unconfirmed = active.filter((v) => !v.confirm.confirmed).sort(byName);
  const finished = views.filter((v) => v.phase === "done").sort((a, b) => lastKnownDate(b.exam).localeCompare(lastKnownDate(a.exam)));
  const openNow = confirmed.filter((v) => v.phase === "applyOpen").length;
  const soonest = comingUp[0];
  // The page date is the newest time anyone CHECKED an exam (not a nightly date roll-over).
  const checkedAt = newest(allExams.map((e) => e.lastVerifiedAt));

  const staffing = examsData?.staffing ?? [];
  const sum = (pick: (r: DepartmentStaffing) => number) => staffing.reduce((n, r) => n + pick(r), 0);
  const staffingSource = staffing.find((r) => r.sourceUrl)?.sourceUrl ?? null;

  const coming = useShowAll(comingUp, FIRST_SHOWN);
  const posts = useShowAll(staffing, FIRST_SHOWN);
  const bold = (c: React.ReactNode) => <strong>{c}</strong>;

  /** "Held on 14 Dec 2026. The result is not out yet." */
  const heldLine = (v: ExamView) => {
    const h = v.exam.held;
    return t(h?.firstRound ? (h.resultOut ? "held.mainNext" : "held.first") : "held.all", { days: heldDays(v.exam) ?? "none" });
  };
  const nameRow = (v: ExamView) => (
    <Row key={v.exam.id} media={<IconChip icon={iconOf(v.exam)} size={36} />} title={v.name} sub={v.official ?? v.exam.organizingBody ?? v.exam.department} onOpen={() => setSelected(v)} />
  );

  const answer =
    views.length === 0 ? (
      t("description")
    ) : confirmed.length === 0 ? (
      t.rich("v5.explainerNone", { total: views.length, b: bold })
    ) : (
      <>
        {openNow > 0 ? t.rich("answer.some", { n: openNow, b: bold }) : t("answer.none")}
        {soonest?.next && <> {t.rich("answer.next", { next: t(`countdown.${stepName(soonest.exam, soonest.next.key)}`, { name: soonest.name, when: t("whenLower", { n: soonest.next.days ?? 0 }) }), b: bold })}</>}
        {over.length > 0 && !soonest && <> {t.rich("answer.over", { n: over.length, b: bold })}</>}
        {waiting.length > 0 && !soonest && <> {t.rich("answer.waiting", { n: waiting.length, b: bold })}</>}
      </>
    );

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("exams")}
        description={answer}
        freshness={checkedAt ? { asOf: checkedAt, maxAgeDays: CONFIRM_DAYS } : undefined}
        source={views.length > 0 ? { label: t("sourcePill") } : undefined}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && views.length === 0 && <NoDataCard module="exams" district={district} state={state} />}

      {comingUp.length > 0 && (
        <Section title={t("comingTitle")}>
          <CardGrid cols={comingUp.length === 1 ? "minmax(0, 1fr)" : CARD_COLS}>
            {coming.rows.map((v) => {
              const body = v.exam.organizingBody ?? v.exam.department;
              return (
                <TapPicture
                  key={v.exam.id}
                  media={<IconChip icon={iconOf(v.exam)} size={40} />}
                  title={v.name}
                  local={v.official ?? body}
                  badge={v.phase === "applyOpen" && <Pill tone="live">{t("openPill")}</Pill>}
                  onOpen={() => setSelected(v)}
                >
                  {comingUp.length === 1 && v.next?.date && (
                    <span className="ftp-num" style={{ fontSize: "var(--ftp-fs-28)", lineHeight: "34px", fontWeight: 700, color: "var(--hue-deep)" }}>
                      {f.date(v.next.date, { day: "numeric", month: "long", year: "numeric" })}
                    </span>
                  )}
                  <Lines
                    rows={[
                      {
                        icon: CalendarClock,
                        text: v.next?.date && (
                          <span suppressHydrationWarning style={{ color: "var(--ftp-text)" }}>
                            {t(`countdownShort.${stepName(v.exam, v.next.key)}`, { when: t("whenLower", { n: v.next.days ?? 0 }) })}
                            {comingUp.length > 1 && ` · ${f.date(v.next.date, { day: "numeric", month: "short", year: "numeric" })}`}
                          </span>
                        ),
                      },
                      { icon: UsersRound, text: v.exam.vacancies ? t("postsLine", { n: v.exam.vacancies, count: f.number(v.exam.vacancies) }) : null },
                    ]}
                  />
                </TapPicture>
              );
            })}
          </CardGrid>
          {coming.button}
        </Section>
      )}

      {over.length > 0 && (
        <Section title={t("overTitle")}>
          <Rows label={t("overTitle")}>
            {over.map((v) => (
              <Row key={v.exam.id} media={<IconChip icon={iconOf(v.exam)} size={36} />} title={v.name} sub={heldLine(v)} onOpen={() => setSelected(v)} />
            ))}
          </Rows>
        </Section>
      )}

      {waiting.length > 0 && (
        <Section title={t("waitingTitle")}>
          <Rows label={t("waitingTitle")}>{waiting.map(nameRow)}</Rows>
        </Section>
      )}

      {staffOnly.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <RowFold title={<LevelTitle icon={BriefcaseBusiness}>{t("staffOnly.title")}</LevelTitle>} note={t("staffOnly.note")}>{staffOnly.map(nameRow)}</RowFold>
        </div>
      )}

      {unconfirmed.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <RowFold title={<LevelTitle icon={CircleHelp} count={f.number(unconfirmed.length)}>{t("v5.notConfirmed")}</LevelTitle>}>{unconfirmed.map(nameRow)}</RowFold>
        </div>
      )}

      {finished.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <RowFold title={<LevelTitle icon={CircleCheckBig} count={f.number(finished.length)}>{t("finishedTitle")}</LevelTitle>}>{finished.map(nameRow)}</RowFold>
        </div>
      )}

      {staffing.length > 0 && (
        <Section title={t("staffingTitle", { name: districtName })}>
          {sum((r) => r.sanctionedPosts) > 0 && (
            <Card style={{ marginBottom: 12 }}>
              <Ring beside size={88} pct={(sum((r) => r.workingStrength) / sum((r) => r.sanctionedPosts)) * 100} label={t("staffingShare")} />
            </Card>
          )}
          <p className="ftp-body ftp-prose" style={{ marginBottom: 12 }}>
            {t.rich("staffingSentence", {
              sanctioned: f.number(sum((r) => r.sanctionedPosts)),
              working: f.number(sum((r) => r.workingStrength)),
              vacant: f.number(sum((r) => r.vacantPosts)),
              b: bold,
            })}{" "}
            <AsOfText asOf={newest(staffing.map((r) => r.asOfDate))} />
            {staffingSource && <> · <SourcePill label={hostOf(withScheme(staffingSource))} href={withScheme(staffingSource)} /></>}
          </p>
          <Rows label={t("staffingTitle", { name: districtName })}>
            {posts.rows.map((r) => (
              <Row
                key={r.id}
                media={<IconChip icon={officeIcon({ name: r.department })} size={36} />}
                title={r.roleName}
                sub={r.department}
                aside={t("tableFilled", { working: f.number(r.workingStrength), sanctioned: f.number(r.sanctionedPosts) })}
              />
            ))}
          </Rows>
          {posts.button}
        </Section>
      )}

      {/* The simple words already say this when no exam is confirmed. */}
      {confirmed.length > 0 && unconfirmed.length > 0 && (
        <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a", { sure: running.filter((v) => v.confirm.confirmed).length, n: unconfirmed.length }) }} />
      )}
      <TopicNext locale={locale} state={state} district={district} topic="exams" />
      <PageEnd module="exams" locale={locale} state={state} district={district} />

      {selected && (
        <ExamSheet
          view={selected}
          now={now}
          news={newsQ.data?.data?.byExam?.[selected.exam.id] ?? []}
          newsLoading={newsQ.isLoading}
          newsError={Boolean(newsQ.error)}
          onClose={close}
        />
      )}
    </ModulePage>
  );
}

export default function ExamsPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("exams")}>
      <ExamsPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
