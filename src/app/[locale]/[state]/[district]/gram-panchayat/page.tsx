/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Village councils (design v7): "Who runs my village, and what happened to
// its money?"
//
//    PageHeader (the answer: how many councils, how much rural work) → what
//    a council is and where to look up your own → the village jobs scheme's
//    figures and why they matter → one row per council when we hold checked
//    records (a tap opens every figure) → AI insight → Share / Compare. A fully urban district names its
//    municipal body instead (per-district config, so Pune is not treated
//    like Mumbai).
//
//  Data: usePanchayats() (the district's GramPanchayat rows; none are sent
//  until a checked source writes them, plus `snapshot`, the district's
//  MGNREGA figures, shown by MgnregaSnapshot) and useOverview() for taluk
//  names. Amounts are whole rupees, shown in lakh / crore. Every word comes
//  from "page_gram-panchayat". Panchayat names are data: the local-script
//  name leads when it is in the reader's language.
"use client";

import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { Building2, Droplets, ExternalLink, IndianRupee, Landmark, Shovel } from "lucide-react";
import { useOverview, usePanchayats } from "@/hooks/useRealtimeData";
import { useFormat, useModuleText } from "@/i18n/client";
import { Chips, EmptyState, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, PrimaryButton, Section, useShowAll } from "@/components/district/ui";
import { SearchBox } from "@/components/district/calm-parts";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { PageActions } from "@/components/district/page-kit";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { namePair, useDistrictName } from "@/components/land-water/visuals";
import { EGRAMSWARAJ, MERI_PANCHAYAT, JOBS_SCHEME, PanchayatSheet, type PanchayatRow } from "@/components/land-water/PanchayatSheet";
import MgnregaSnapshot, { useMgnregaAnswer, useMgnregaWhy, type MgnregaData } from "@/components/land-water/MgnregaSnapshot";
import { Row, Rows } from "@/components/services-2/rows";
import { getStateConfig } from "@/lib/constants/state-config";
import { scriptLang } from "@/lib/utils/script-lang";

/** eGramSwaraj publishes monthly; older records count as old. */
const MAX_AGE_DAYS = 90;
/** The MGNREGA page is read daily; older than this counts as old. */
const NREGA_MAX_AGE_DAYS = 7;
/** Show the search box when there are more councils than this. */
const SEARCH_FROM = 8;

function GramPanchayatInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_gram-panchayat");
  const f = useFormat();
  const mt = useModuleText();
  const districtName = useDistrictName(state, district);
  const { data, isLoading, error } = usePanchayats(district, state);
  const { data: overview } = useOverview(district, state);
  const [search, setSearch] = useState("");
  const [talukFilter, setTalukFilter] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);

  /** Whole rupees → "₹12.3 lakh" or, from 1 crore up, "₹1.2 crore". */
  const money = (rupees: number) =>
    rupees >= 1e7
      ? t("crore", { n: f.number(rupees / 1e7, { maximumFractionDigits: 2 }) })
      : t("lakh", { n: f.number(rupees / 1e5, { maximumFractionDigits: 1 }) });
  const pct = (n: number) => f.number(n / 100, { style: "percent", maximumFractionDigits: 0 });

  const gps = (data?.data ?? []) as PanchayatRow[];
  // The district's MGNREGA figures, or null.
  const nrega = (data?.snapshot ?? null) as MgnregaData | null;
  const nregaAnswer = useMgnregaAnswer(nrega, districtName);
  const nregaWhy = useMgnregaWhy(nrega);
  const nregaDate = nrega ? nrega.asOf ?? nrega.data.asOf ?? null : null;

  // Taluk names from the district overview (by id), in the reader's script when it matches.
  const taluks = overview?.data?.taluks ?? [];
  const talukName = (id: string | null | undefined) => {
    const tk = id ? taluks.find((x) => x.id === id) : undefined;
    if (!tk) return null;
    return tk.nameLocal && scriptLang(tk.nameLocal) === locale ? tk.nameLocal : tk.name;
  };
  const talukCounts = new Map<string, number>();
  for (const g of gps) if (g.talukId && talukName(g.talukId)) talukCounts.set(g.talukId, (talukCounts.get(g.talukId) ?? 0) + 1);

  const lastUpdated = gps.reduce<string | null>((best, g) => (g.updatedAt && (!best || g.updatedAt > best) ? g.updatedAt : best), null);
  const totalFunds = gps.reduce((s, g) => s + (g.totalFunds ?? 0), 0);
  const totalUsed = gps.reduce((s, g) => s + (g.fundsUtilized ?? 0), 0);

  const q = search.trim().toLowerCase();
  const filtered = gps.filter(
    (g) => (talukFilter === "all" || g.talukId === talukFilter) && (!q || g.name.toLowerCase().includes(q) || (g.nameLocal ?? "").toLowerCase().includes(q)),
  );
  const list = useShowAll(filtered);
  const opened = openId ? gps.find((g) => g.id === openId) ?? null : null;

  /** One line per council: only what is known, never a stand-in. */
  const rowSub = (g: PanchayatRow) =>
    [
      talukName(g.talukId) ? t("talukOf", { taluk: talukName(g.talukId) as string }) : null,
      g.totalFunds
        ? g.fundsUtilized != null
          ? t("fundsUsed", { spent: money(g.fundsUtilized), given: money(g.totalFunds) })
          : t("fundsNotReported", { given: money(g.totalFunds) })
        : null,
    ].filter(Boolean).join(" · ");

  // Urban districts have no gram panchayats: name who governs instead.
  const sc = getStateConfig(state, district);
  const isUrban = !!sc && !sc.gramPanchayatApplicable;
  const ready = !isLoading && !error;
  const noData = ready && gps.length === 0 && !nrega;

  const answer = !ready
    ? undefined
    : gps.length > 0
      ? [
          t("answer", { district: districtName, n: gps.length }),
          totalFunds > 0 ? (totalUsed > 0 ? t("answerFunds", { used: f.number(Math.round((totalUsed / totalFunds) * 100)) }) : t("answerNoSpend")) : null,
        ].filter(Boolean).join(" ")
      : nregaAnswer ?? (isUrban ? t("urbanBody", { district: districtName }) : t("emptyTitle", { district: districtName }));

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("gram-panchayat")}
        description={answer}
        freshness={
          lastUpdated
            ? { asOf: lastUpdated, maxAgeDays: MAX_AGE_DAYS }
            : nrega
              ? { asOf: nregaDate ? `${nregaDate}T12:00:00+05:30` : nrega.fetchedAt, maxAgeDays: NREGA_MAX_AGE_DAYS }
              : undefined
        }
        source={gps.length > 0 ? { label: "eGramSwaraj", href: EGRAMSWARAJ } : nrega ? { label: t("mgnrega.source"), href: nrega.sourceUrl } : undefined}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}

      {ready && !isUrban && (
        <Section title={t("ownTitle")}>
          <p className="ftp-body" style={{ margin: "0 0 12px" }}>{t("whatIs")}</p>
          <div style={{ marginBottom: 12 }}>
            <PrimaryButton icon={ExternalLink} href={MERI_PANCHAYAT} external>{t("ownMeri")}</PrimaryButton>
          </div>
          <Rows label={t("ownTitle")}>
            <Row media={<IconChip icon={IndianRupee} size={36} />} title="eGramSwaraj" titleLang="en" sub={t("ownEgs")} href={EGRAMSWARAJ} />
            <Row media={<IconChip icon={Shovel} size={36} />} title={t("ownJobs")} sub={t("ownJobsSub")} href={JOBS_SCHEME} />
          </Rows>
        </Section>
      )}

      {ready && nrega && <MgnregaSnapshot snapshot={nrega} money={money} />}
      {ready && nregaWhy && <TopicWhy locale={locale} state={state} district={district} why={nregaWhy} />}

      {noData && isUrban && sc?.municipalBody && (
        <Section title={t("urbanTitle")}>
          <Rows label={t("urbanTitle")}>
            <Row media={<IconChip icon={Building2} size={36} />} title={sc.municipalBody} titleLang="en" sub={t("municipalBodyText", { district: districtName })} />
            {sc.waterBoard && <Row media={<IconChip icon={Droplets} size={36} />} title={sc.waterBoard} titleLang="en" sub={t("waterSupplyText")} />}
          </Rows>
          <p className="ftp-source" style={{ marginTop: 8 }}>{t("urbanSource")}</p>
        </Section>
      )}

      {gps.length > 0 && (
        <Section title={t("allTitle")}>
          {gps.length > SEARCH_FROM && <SearchBox value={search} onChange={setSearch} label={t("searchLabel")} placeholder={t("searchPlaceholder")} />}
          {talukCounts.size >= 2 && (
            <div style={{ marginBottom: 12 }}>
              <Chips
                label={t("rowTaluk")}
                value={talukFilter}
                onChange={setTalukFilter}
                items={[
                  { value: "all", label: t("talukAll"), count: gps.length },
                  ...Array.from(talukCounts.entries()).map(([id, n]) => ({ value: id, label: talukName(id) as string, count: n })),
                ]}
              />
            </div>
          )}
          {filtered.length === 0 ? (
            <EmptyState title={t("noMatch", { q: search })} />
          ) : (
            <Rows label={t("allTitle")}>
              {list.rows.map((g) => {
                const n = namePair(g.name, g.nameLocal, locale);
                return (
                  <Row
                    key={g.id}
                    media={<IconChip icon={Landmark} size={36} />}
                    title={n.primary}
                    titleLang={n.primaryLang}
                    sub={rowSub(g)}
                    aside={g.totalFunds && g.fundsUtilized != null ? pct((g.fundsUtilized / g.totalFunds) * 100) : undefined}
                    onOpen={() => setOpenId(g.id)}
                  />
                );
              })}
            </Rows>
          )}
          {list.button}
        </Section>
      )}

      <TopicNext locale={locale} state={state} district={district} topic="gram-panchayat" />

      {(gps.length > 0 || nrega) && <AIInsightCard module="gram-panchayat" district={district} />}

      <PageActions locale={locale} district={district} moduleSlug="gram-panchayat" shareText={answer} />

      <PanchayatSheet gp={opened} locale={locale} taluk={opened ? talukName(opened.talukId) : null} money={money} onClose={() => setOpenId(null)} />
    </ModulePage>
  );
}

export default function GramPanchayatPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("gram-panchayat")}>
      <GramPanchayatInner params={params} />
    </ModuleErrorBoundary>
  );
}
