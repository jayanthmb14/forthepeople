/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// How to get certificates: which office, which papers, what it costs.
//   title and the answer → the guides as a plain list (a search field only
//   when there are more than SEARCH_FROM) → news, share.
// A row opens the guide in a sheet: where to go, fee, time, steps, papers to
// tick, Apply online and Find the office. ?open=<guide id> opens it directly
// (Govt offices links here).
// Guide names, offices, fees and steps are data and stay as published.
"use client";

import { use, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import NoDataCard from "@/components/common/NoDataCard";
import { useServices } from "@/hooks/useRealtimeData";
import type { ServiceGuide } from "@/hooks/useRealtimeData";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { ErrorBlock, LoadingShell, ModulePage, PageHeader, Section, useShowAll } from "@/components/district/ui";
import { HowItWorks } from "@/components/district/visuals";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import PageEnd from "@/components/services-1/PageEnd";
import { usePlaceName } from "@/components/services-1/kit";
import { Row, Rows } from "@/components/services-2/rows";
import {
  ActionLink,
  Checklist,
  SearchBox,
  SheetBlock,
  SheetNote,
  SheetSmall,
  dataLang,
  extUrl,
  hostOf,
  searchRows,
} from "@/components/services-2/kit";
import { useUrlQuery } from "@/hooks/useUrlQuery";

/** The API sends every column; the shared type leaves a few out. */
type Guide = ServiceGuide & { officeLocal?: string | null; onlinePortal?: string | null };

/** A list longer than this gets a search field. */
const SEARCH_FROM = 8;
/** A fee longer than this is a sentence: it is shown in the sheet only. */
const SHORT_FEE = 24;

const bold = (c: React.ReactNode) => <strong>{c}</strong>;

function ServicesPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const base = `/${locale}/${state}/${district}`;
  const t = useTranslations("page_services");
  const mt = useModuleText();
  const localName = usePlaceName();
  const districtName = useDistrictName(state, district);
  const pathname = usePathname();
  const asked = useUrlQuery().get("open");
  const { data, isLoading, error } = useServices(district, state);
  const [search, setSearch] = useState("");
  // ?open=<id> from another page opens that guide straight away.
  const [picked, setOpenId] = useState<string | null | undefined>(undefined);
  const openId = picked === undefined ? asked : picked;

  // No page date: ServiceGuide.updatedAt moves on any bulk edit, so it is
  // not the day the fees and steps were checked (Sept 2026 audit).
  const guides: Guide[] = ((data?.data ?? []) as Guide[]).filter((s) => s.active);
  const online = guides.filter((s) => extUrl(s.onlineUrl)).length;
  const found = searchRows(guides, search, (s) => [s.serviceName, s.serviceNameLocal, s.category, s.office, s.officeLocal]);
  const list = useShowAll(found, SEARCH_FROM);

  const open = guides.find((g) => g.id === openId) ?? null;
  const closeSheet = () => {
    setOpenId(null);
    // Drop ?open= so a refresh does not reopen the sheet.
    if (asked) window.history.replaceState(null, "", pathname);
  };
  const openUrl = open ? extUrl(open.onlineUrl) : null;
  const officesHref = (office: string) => `${base}/offices?q=${encodeURIComponent(office)}`;

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("services")}
        description={
          guides.length > 0
            ? t.rich(online === 0 ? "explainerNone" : online === guides.length ? "explainerAll" : "explainer", { total: guides.length, online, district: districtName, b: bold })
            : t("description")
        }
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && guides.length === 0 && <NoDataCard module="services" district={district} state={state} />}

      {!isLoading && !error && guides.length > 0 && (
        <Section title={t("list.title")}>
          {guides.length > SEARCH_FROM && (
            <div style={{ marginBottom: 12 }}>
              <SearchBox id="guide-search" label={t("list.searchLabel")} placeholder={t("list.searchPlaceholder")} value={search} onChange={setSearch} />
            </div>
          )}
          {found.length === 0 ? (
            <p className="ftp-body" role="status">{t("list.noMatch")}</p>
          ) : (
            <Rows label={t("list.title")}>
              {list.rows.map((s) => {
                const name = localName(s.serviceName, s.serviceNameLocal);
                const office = localName(s.office, s.officeLocal);
                const facts = [s.timeline, s.fees && s.fees.length <= SHORT_FEE ? s.fees : null].filter(Boolean).join(" · ");
                return (
                  <Row
                    key={s.id}
                    title={name.text}
                    titleLang={name.lang ?? dataLang(name.text, locale)}
                    sub={
                      <>
                        <span lang={office.lang ?? dataLang(office.text, locale)}>{office.text}</span>
                        {facts && <span lang={dataLang(facts, locale)}> · {facts}</span>}
                      </>
                    }
                    aside={extUrl(s.onlineUrl) && online < guides.length ? t("list.online") : undefined}
                    onOpen={() => setOpenId(s.id)}
                  />
                );
              })}
            </Rows>
          )}
          {list.button}
        </Section>
      )}

      <PageEnd module="services" locale={locale} state={state} district={district} />

      {/* Everything about one guide. */}
      <DetailSheet
        open={!!open}
        onClose={closeSheet}
        title={open?.serviceName ?? ""}
        titleLang={open ? dataLang(open.serviceName, locale) : undefined}
        subtitle={open?.serviceNameLocal ? <span lang={dataLang(open.serviceNameLocal, locale)}>{open.serviceNameLocal}</span> : undefined}
        footer={
          open && (
            <>
              {openUrl && (
                <ActionLink href={openUrl} primary newTab>
                  {t("sheet.apply")}
                </ActionLink>
              )}
              <ActionLink href={officesHref(open.office)} primary={!openUrl}>
                {t("sheet.findOffice")}
              </ActionLink>
            </>
          )
        }
      >
        {open && (
          <>
            <SheetNote>
              {t.rich(openUrl ? "sheet.noteOnline" : "sheet.noteOffice", { office: open.office, docs: open.documentsNeeded.length, b: bold })}
            </SheetNote>
            <DetailList
              rows={[
                {
                  label: t("sheet.where"),
                  value: open.officeLocal && open.officeLocal !== open.office ? (
                    <>
                      {open.office}
                      <br />
                      <span lang={dataLang(open.officeLocal, locale)}>
                        {open.officeLocal}
                      </span>
                    </>
                  ) : (
                    open.office
                  ),
                  lang: dataLang(open.office, locale),
                },
                { label: t("sheet.fee"), value: open.fees, lang: dataLang(open.fees, locale) },
                { label: t("sheet.time"), value: open.timeline, lang: dataLang(open.timeline, locale) },
                {
                  label: t("sheet.online"),
                  value: openUrl ? (open.onlinePortal?.trim() || hostOf(openUrl)) : t("sheet.onlineNo"),
                },
              ]}
            />

            {open.steps.length > 0 && (
              <SheetBlock title={t("sheet.steps")}>
                <div lang={dataLang(open.steps[0], locale)}>
                  <HowItWorks steps={open.steps.map((s) => ({ title: s }))} />
                </div>
              </SheetBlock>
            )}

            {open.documentsNeeded.length > 0 && (
              <SheetBlock title={t("sheet.docs")}>
                <Checklist
                  key={open.id}
                  items={open.documentsNeeded}
                  lang={dataLang(open.documentsNeeded[0], locale)}
                  status={(done, total) => t("sheet.ready", { done, total })}
                />
              </SheetBlock>
            )}

            {open.tips && (
              <SheetBlock title={t("sheet.tip")}>
                <p lang={dataLang(open.tips, locale)} className="ftp-body">
                  {open.tips}
                </p>
              </SheetBlock>
            )}

            <SheetSmall>{t("sheet.check")}</SheetSmall>
          </>
        )}
      </DetailSheet>
    </ModulePage>
  );
}

export default function ServicesPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("services")}>
      <ServicesPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
