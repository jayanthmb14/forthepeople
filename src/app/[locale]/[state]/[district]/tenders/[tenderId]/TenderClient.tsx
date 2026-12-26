/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// One tender — the work in one sentence and the button to the portal, then
// the facts and dates, what changed, the award, the documents and, when
// the notice lists its rules, "Can I apply?". Parts without data are not
// drawn. Titles, buyers and document names stay exactly as published.
// Data: /api/tenders/<district>/<tenderId>.
"use client";

import { use } from "react";
import { Award, Banknote, CalendarClock, CircleDot, HandHeart, IndianRupee, MapPin, Tag, Users, type LucideIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Card, IconChip, ModulePage, PageHeader, Section, LoadingShell, ErrorBlock, formatIST } from "@/components/district/ui";
import { Facts } from "@/components/district/pictures";
import { PageActions } from "@/components/district/page-kit";
import { ActionLink } from "@/components/services-2/kit";
import { Row, Rows } from "@/components/services-2/rows";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { changeIcon, documentIcon, eventIcon, flagIcon, purchaseIcon } from "@/components/tenders/icons";
import EligibilityWizard from "@/components/tenders/EligibilityWizard";
import TenderDisclaimer from "@/components/tenders/TenderDisclaimer";
import { useTenderStatus, useTimeLeft } from "@/components/tenders/TenderRows";
import type { TenderDetail, TimelineEvent } from "@/components/tenders/types";
import { useMoney } from "@/components/money/useMoney";
import { safeUrl } from "@/components/money/TapCard";
import { useFormat, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { tendersUrl } from "@/lib/page-queries";

const DAY_MS = 86_400_000;
/** 00:00 IST is 18:30 UTC. */
const IST_MIDNIGHT = 18.5 * 3_600_000;

const b = (c: React.ReactNode) => <strong>{c}</strong>;

export default function TenderDetailPage({ params }: { params: Promise<{ locale: string; state: string; district: string; tenderId: string }> }) {
  const { locale, state: stateSlug, district: districtSlug, tenderId } = use(params);
  const t = useTranslations("page_tenders");
  const mt = useModuleText();
  const f = useFormat();
  const m = useMoney();
  const status = useTenderStatus();
  const timeLeft = useTimeLeft();
  const { data, isLoading, error } = useQuery(apiQuery<TenderDetail>(tendersUrl(districtSlug, tenderId)));

  const base = `/${locale}/${stateSlug}/${districtSlug}/tenders`;
  if (isLoading) return <ModulePage><LoadingShell rows={4} /></ModulePage>;
  if (error || !data) {
    return (
      <ModulePage>
        <PageHeader title={mt.label("tenders")} backHref={base} backLabel={t("backToTenders")} />
        <ErrorBlock message={t("detail.loadError")} />
      </ModulePage>
    );
  }

  const td = data.tender;
  const date = (iso: string) => f.date(iso, { day: "numeric", month: "short", year: "numeric" });
  /** Date and time; the date alone when the portal gave no time (midnight). */
  const when = (iso: string) => (new Date(iso).getTime() % DAY_MS === IST_MIDNIGHT ? date(iso) : formatIST(iso, f.intl));
  /** Rupees, or null when the portal gives no amount. */
  const money = (v: string | null) => (Number(v) > 0 ? m.short(v) : null);
  const value = money(td.estimatedValueInr);
  const left = timeLeft(td.bidSubmissionEnd);
  const sourceUrl = safeUrl(td.sourceUrl);
  const place = td.locationTaluk ? `${td.locationTaluk}, ${td.locationDistrict}` : td.locationDistrict;
  const bullets = td.aiSummary?.plainBullets;
  const keptFor = [td.mseReserved ? t("tag.mse") : null, td.startupExempt ? t("tag.startup") : null].filter(Boolean).join(", ");

  /** "Corrigendum #2" → "Change 2"; "Completed" and "Expected completion" kept apart. */
  const eventName = (e: TimelineEvent) => {
    if (e.type === "CORRIGENDUM") return t("timeline.corrigendumN", { n: /#(\d+)/.exec(e.label)?.[1] ?? "" });
    if (e.type === "COMPLETION" && e.label === "Completed") return t("timeline.COMPLETED");
    return t.has(`timeline.${e.type}`) ? t(`timeline.${e.type}`) : e.label;
  };

  return (
    <ModuleErrorBoundary moduleName={mt.label("tenders")}>
      <ModulePage>
        <PageHeader
          title={td.title}
          description={
            <>
              {t.rich("detail.answer", {
                authority: td.authority.name,
                hasValue: value ? "yes" : "no",
                value: value ?? "",
                closed: new Date(td.bidSubmissionEnd).getTime() <= new Date().getTime() ? "yes" : "no",
                date: date(td.bidSubmissionEnd),
                b,
              })}
              {left && <> {left}.</>}
            </>
          }
          backHref={base}
          backLabel={t("backToTenders")}
          freshness={td.lastCheckedAt ? { asOf: td.lastCheckedAt } : undefined}
          source={{ label: td.sourcePortal, href: sourceUrl ?? undefined }}
          actions={sourceUrl ? <ActionLink href={sourceUrl} primary newTab>{t("detail.viewSource")}</ActionLink> : undefined}
        />

        {(td.description || bullets) && (
          <Section title={t("detail.plainTitle")}>
            <Card>
              {bullets && (bullets.what || bullets.whoCanApply || bullets.deadline) ? (
                <ul className="ftp-body" style={LIST}>
                  {bullets.what && <Line icon={purchaseIcon(td.title, td.category?.name)}>{t.rich("detail.what", { text: bullets.what, s: b })}</Line>}
                  {bullets.whoCanApply && <Line icon={Users}>{t.rich("detail.who", { text: bullets.whoCanApply, s: b })}</Line>}
                  {bullets.deadline && <Line icon={CalendarClock}>{t.rich("detail.deadline", { text: bullets.deadline, s: b })}</Line>}
                </ul>
              ) : (
                <p className="ftp-body" lang="en" style={{ maxWidth: "72ch" }}>{td.description}</p>
              )}
            </Card>
            {td.aiSummary?.plainEnglishSummary && (
              <details className="ftp-fold">
                <summary>{t("detail.fullTitle")}</summary>
                <div className="ftp-fold-body">
                  <p lang="en" style={{ margin: 0, whiteSpace: "pre-wrap" }}>{td.aiSummary.plainEnglishSummary}</p>
                  <p className="ftp-label" style={{ marginTop: 8, fontWeight: 400 }}>
                    {t("detail.fullNote", { model: td.aiSummary.aiModel, time: formatIST(td.aiSummary.generatedAt, f.intl) ?? "" })}
                  </p>
                </div>
              </details>
            )}
          </Section>
        )}

        <Section title={t("detail.facts")}>
          <Card>
            <Facts
              label={t("detail.facts")}
              rows={[
                { icon: CircleDot, label: t("sheet.status"), value: status(td.status) },
                { icon: MapPin, label: t("sheet.place"), value: place },
                { icon: Tag, label: t("sheet.category"), value: td.category?.name },
                { icon: Banknote, label: t("sheet.emd"), value: money(td.emdAmountInr) ?? (keptFor ? t("detail.exempt") : null) },
                { icon: IndianRupee, label: t("sheet.fee"), value: money(td.tenderFeeInr) },
                { icon: HandHeart, label: t("sheet.keptFor"), value: keptFor || null },
              ]}
            />
          </Card>
        </Section>

        {data.timeline.length > 0 && (
          <Section title={t("detail.dates")}>
            <Card>
              <Facts label={t("detail.dates")} rows={data.timeline.map((e) => ({ icon: eventIcon(e.type), label: eventName(e), value: when(e.at) }))} />
            </Card>
          </Section>
        )}

        {td.redFlags.length > 0 && (
          <Section title={t("detail.flagsTitle")}>
            <p className="ftp-body" style={{ marginBottom: 12, maxWidth: "72ch" }}>{t("detail.flagsIntro")}</p>
            <Rows label={t("detail.flagsTitle")}>
              {td.redFlags.map((x) => (
                <Row
                  key={x.flagType}
                  media={<IconChip icon={flagIcon(x.flagType)} size={36} />}
                  title={t.has(`flagTitle.${x.flagType}`) ? t(`flagTitle.${x.flagType}`) : x.flagType}
                  sub={x.referenceRule ? `${x.factualStatement} (${x.referenceRule})` : x.factualStatement}
                  subLang="en"
                />
              ))}
            </Rows>
          </Section>
        )}

        {td.corrigenda.length > 0 && (
          <Section title={t("detail.corrigendaTitle")}>
            <Rows label={t("detail.corrigendaTitle")}>
              {td.corrigenda.map((c) => (
                <Row
                  key={c.id}
                  media={<IconChip icon={changeIcon(c.changeType)} size={36} />}
                  title={t.has(`changeType.${c.changeType}`) ? t(`changeType.${c.changeType}`) : c.changeType.replace(/_/g, " ")}
                  sub={c.summaryPlain}
                  subLang="en"
                  aside={date(c.issuedAt)}
                />
              ))}
            </Rows>
          </Section>
        )}

        {td.awards.length > 0 && (
          <Section title={t("detail.awardTitle")}>
            <Rows label={t("detail.awardTitle")}>
              {td.awards.map((a) => (
                <Row
                  key={a.id}
                  media={<IconChip icon={Award} size={36} />}
                  title={a.winnerName}
                  titleLang="en"
                  sub={a.priceHitRatePct !== null ? t("detail.ofEstimate", { pct: f.number(a.priceHitRatePct, { maximumFractionDigits: 1 }), date: date(a.awardedAt) }) : date(a.awardedAt)}
                  aside={money(a.awardedAmountInr)}
                />
              ))}
            </Rows>
          </Section>
        )}

        {td.documents.length > 0 && (
          <Section title={t("detail.documents")}>
            <Rows label={t("detail.documents")}>
              {td.documents.map((d) => (
                <Row key={d.id} media={<IconChip icon={documentIcon(d.docType)} size={36} />} href={safeUrl(d.sourceUrl) ?? undefined} title={d.displayName} titleLang="en" sub={d.docType} />
              ))}
            </Rows>
          </Section>
        )}

        {td.eligibility && (
          <Section title={t("detail.canApply")}>
            <EligibilityWizard eligibility={td.eligibility} tenderMseReserved={td.mseReserved} tenderStartupExempt={td.startupExempt} />
          </Section>
        )}

        <p className="ftp-body" style={{ margin: "24px 0 0", maxWidth: "72ch" }}>{t("detail.checkPortal")}</p>
        <TenderDisclaimer href={`${base}/disclaimer`} />

        <div style={{ marginTop: 24 }}>
          <PageActions
            locale={locale}
            district={districtSlug}
            moduleSlug="tenders"
            compare={false}
            shareText={t("detail.shareText", { title: td.title, date: date(td.bidSubmissionEnd) })}
          />
        </div>
      </ModulePage>
    </ModuleErrorBoundary>
  );
}

function Line({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <li style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
      <Icon size={18} aria-hidden style={{ flexShrink: 0, marginTop: 2, color: "var(--hue)" }} />
      <span>{children}</span>
    </li>
  );
}

const LIST: React.CSSProperties = { listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10, maxWidth: "72ch" };
