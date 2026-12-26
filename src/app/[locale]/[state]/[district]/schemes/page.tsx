/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Government schemes: what can I get, and how do I apply?
//   one sentence (how many, how many online) → the schemes as cards: an
//   icon for the kind of help, the name, what it gives, where it runs; a card
//   opens who can get it, the usual steps and papers, and the official site
//   → how it usually works, in four steps → news, share.
// Scheme names and eligibility stay as published. The usual steps and papers
// are shown as "usually", with a pointer to the official site.
"use client";

import { use, useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { BookOpen, Laptop, MapPin, PenLine, ScrollText, Tag, UserCheck, UsersRound } from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import NoDataCard from "@/components/common/NoDataCard";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { CardGrid, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, Section, useShowAll } from "@/components/district/ui";
import { TapPicture } from "@/components/district/pictures";
import { HowItWorks } from "@/components/district/visuals";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { ActionLink, SheetBlock, SheetNote, SheetSmall, TagList, extUrl, firstUrl, hostOf } from "@/components/services-2/kit";
import { CARD_COLS, Lines } from "@/components/services-2/cards";
import { useSchemes, type Scheme } from "@/hooks/useRealtimeData";
import { useDistrictName, useFormat, useModuleText, usePlaceText } from "@/i18n/client";
import { downloadCSV, todayISO } from "@/lib/csv";
import { amountBasis } from "@/lib/schemes/amount-basis";
import { KIND_ICON, audiences, catKey, docsFor, levelKey, schemeKind, splitEligibility, stepsFor, type LevelKey, type SchemeKind } from "./scheme-kinds";

const FIRST_SHOWN = 6;
const FINDER = "https://www.myscheme.gov.in";

/** Published words that few readers know, said in plain ones (page_schemes.plain.<key>). */
const PLAIN_WORDS = [
  [/pre\s*(?:&|and)\s*post[- ]matric scholarship/i, "matric"],
  [/farm pond.*drip irrigation subsidy/i, "farmPond"],
  [/tap water connection/i, "tap"],
  // Named, but with no words on what it gives: what the name itself says.
  [/\(free coaching\)/i, "coaching"],
  [/\(citizen services portal\)/i, "portal"],
  [/one district one product/i, "oneProduct"],
] as const;

/** Everything the list and the sheet need about one scheme, worked out once. */
interface SchemeView {
  s: Scheme;
  kind: SchemeKind;
  level: LevelKey | null;
  who: string | null;
  what: string | null;
  apply: string | null;
}

function describe(s: Scheme): SchemeView {
  const { who, what } = splitEligibility(s.eligibility);
  return { s, kind: schemeKind(s.category, s.name), level: levelKey(s.level), who, what, apply: extUrl(s.applyUrl) };
}

/**
 * What a scheme gives, in one line: the amount with its unit when the unit
 * is known (src/lib/schemes/amount-basis.ts), else the published words, else
 * the kind of help.
 */
function useWhatYouGet() {
  const t = useTranslations("page_schemes");
  const f = useFormat();
  return ({ s, kind, what }: SchemeView): { text: string; lang?: string } => {
    const basis = amountBasis(s.name);
    if (basis && s.amount && s.amount > 0) {
      const amount = f.number(s.amount, { style: "currency", currency: "INR", maximumFractionDigits: 0 });
      const text = t(`amount.${basis}`, { amount });
      // Loans and pensions read on their own; the rest say what the money is for.
      if (basis === "loanUpTo" || basis === "pensionMonth") return { text };
      if (basis === "coverYear") return { text: kind === "health" ? t("get.health", { amount: t("amount.perYear", { amount }) }) : text };
      return { text: t(`get.${kind}`, { amount: text }) };
    }
    const plain = PLAIN_WORDS.find(([re]) => re.test(what ?? s.name));
    if (plain) return { text: t(`plain.${plain[1]}`) };
    return what ? { text: what[0].toUpperCase() + what.slice(1), lang: "en" } : { text: t(`getText.${kind}`) };
  };
}

function SchemesPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_schemes");
  const mt = useModuleText();
  const place = usePlaceText();
  const whatYouGet = useWhatYouGet();
  const districtName = useDistrictName(state, district);
  const stateName = place.state(state, state.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()));
  const { data, isLoading, error } = useSchemes(district, state);
  const [openId, setOpenId] = useState<string | null>(null);
  const closeSheet = useCallback(() => setOpenId(null), []);

  const views = useMemo(() => ((data?.data ?? []) as Scheme[]).map(describe), [data]);
  const list = useShowAll(views, FIRST_SHOWN);
  const online = views.filter((v) => v.apply).length;
  const open = views.find((v) => v.s.id === openId) ?? null;

  const onCsv = () =>
    downloadCSV(
      views.map(({ s }) => ({
        name: s.name,
        category: s.category,
        level: s.level ?? "",
        eligibility: s.eligibility ?? "",
        benefit_amount_inr: s.amount ?? "",
        benefit_unit: amountBasis(s.name) ?? "",
        beneficiaries: s.beneficiaryCount ?? "",
        apply_url: s.applyUrl ?? "",
        source: s.source ?? "",
      })),
      `forthepeople_${district}_schemes_${todayISO()}.csv`,
    );

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("schemes")}
        description={
          views.length > 0
            ? t.rich("answer", { district: districtName, total: views.length, online, b: (c) => <strong>{c}</strong> })
            : undefined
        }
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && views.length === 0 && <NoDataCard module="schemes" district={district} state={state} />}

      {list.rows.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <CardGrid cols={CARD_COLS}>
            {list.rows.map((v) => {
              const get = whatYouGet(v);
              const who = audiences(v.who ?? v.s.eligibility).map((a) => t(`aud.${a}`)).join(", ");
              return (
                <TapPicture
                  key={v.s.id}
                  media={<IconChip icon={KIND_ICON[v.kind]} size={40} />}
                  title={v.s.name}
                  titleLang="en"
                  onOpen={() => setOpenId(v.s.id)}
                  hint={t("seeWho")}
                >
                  <span lang={get.lang} style={{ fontWeight: 600, color: "var(--hue-deep)" }}>{get.text}</span>
                  <Lines
                    rows={[
                      { icon: UserCheck, text: who && t("forWho", { who }) },
                      { icon: MapPin, text: v.level && t(`level.${v.level}`, { state: stateName, district: districtName }) },
                      { icon: Laptop, text: v.apply && t("online") },
                    ]}
                  />
                </TapPicture>
              );
            })}
          </CardGrid>
          {list.button}
          <TopicWhy
            locale={locale}
            state={state}
            district={district}
            why={{
              q: t("why.q", { n: views.length }),
              a: t.rich("why.a", {
                a: (c) => (
                  <a href={FINDER} target="_blank" rel="noopener noreferrer">
                    {c}
                  </a>
                ),
              }),
            }}
          />
        </div>
      )}

      {views.length > 0 && (
        <Section title={t("sheet.how")}>
          <HowItWorks steps={stepsFor("other").map((st) => ({ title: t(`step.${st.key}`) }))} />
        </Section>
      )}

      <TopicNext locale={locale} state={state} district={district} topic="schemes" />
      <PageEnd module="schemes" locale={locale} state={state} district={district} onCsv={views.length > 0 ? onCsv : undefined} />

      {open && <SchemeSheet v={open} get={whatYouGet(open)} onClose={closeSheet} districtName={districtName} stateName={stateName} />}
    </ModulePage>
  );
}

function SchemeSheet({
  v,
  get,
  onClose,
  districtName,
  stateName,
}: {
  v: SchemeView;
  get: { text: string; lang?: string };
  onClose: () => void;
  districtName: string;
  stateName: string;
}) {
  const t = useTranslations("page_schemes");
  const f = useFormat();
  const { s, kind, level, who, what, apply } = v;
  const sourceUrl = firstUrl(s.source);
  const sourceName = s.source?.split("|").map((x) => x.trim()).find((x) => x && !/^https?:/i.test(x)) ?? (sourceUrl ? hostOf(sourceUrl) : null);
  const groups = audiences(who ?? s.eligibility).map((a) => t(`aud.${a}`));
  const category = t.has(`cat.${catKey(s.category)}`) ? t(`cat.${catKey(s.category)}`) : s.category;
  return (
    <DetailSheet
      open
      onClose={onClose}
      icon={KIND_ICON[kind]}
      title={s.name}
      footer={
        apply || sourceUrl ? (
          <>
            {apply && <ActionLink href={apply} primary newTab>{t("sheet.apply")}</ActionLink>}
            {sourceUrl && sourceUrl !== apply && <ActionLink href={sourceUrl} newTab>{t("sheet.openSource")}</ActionLink>}
          </>
        ) : undefined
      }
    >
      <SheetNote lang={get.lang}>{get.text}</SheetNote>
      <DetailList
        rows={[
          { icon: UserCheck, label: t("sheet.who"), value: groups.join(", ") },
          { icon: ScrollText, label: t("sheet.whoNote"), value: s.eligibility ? <span lang="en">{what && get.lang ? who : s.eligibility}</span> : null },
          { icon: MapPin, label: t("sheet.where"), value: level ? t(`where.${level}`, { state: stateName, district: districtName }) : null },
          { icon: Tag, label: t("sheet.category"), value: category },
          { icon: UsersRound, label: t("sheet.people"), value: s.beneficiaryCount ? f.number(s.beneficiaryCount) : null },
          { icon: PenLine, label: t("sheet.howApply"), value: apply ? t("sheet.applyOnlineAt", { site: hostOf(apply) }) : t("sheet.applyOffice") },
          { icon: BookOpen, label: t("sheet.source"), value: sourceName },
        ]}
      />
      <SheetBlock title={t("sheet.how")}>
        <HowItWorks steps={stepsFor(kind, s.name).map((st) => ({ title: t(`step.${st.key}`) }))} />
      </SheetBlock>
      <SheetBlock title={t("sheet.docs")}>
        <TagList items={docsFor(kind).map((d) => t(`doc.${d}`))} />
      </SheetBlock>
      <SheetSmall>{t("sheet.check")}</SheetSmall>
    </DetailSheet>
  );
}

export default function SchemesPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("schemes")}>
      <SchemesPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
