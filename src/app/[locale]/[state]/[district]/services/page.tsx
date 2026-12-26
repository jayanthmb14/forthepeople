/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// How to get certificates: which office, which papers, what it costs.
//   title and the answer → the guides as cards (a search field only when
//   there are more than SEARCH_FROM) → the four steps every certificate takes
//   → where the offices are → news, share.
// A card opens the guide in a sheet: where to go, fee, time, steps, papers to
// tick, Apply online and Find the office. ?open=<guide id> opens it directly
// (Govt offices links here).
// Guide names, offices, fees and steps are data and stay as published.
"use client";

import { use, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Banknote, Building2, Clock, Globe, Laptop, MapPinned } from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { useServices } from "@/hooks/useRealtimeData";
import type { ServiceGuide } from "@/hooks/useRealtimeData";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { CardGrid, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, Section, useShowAll } from "@/components/district/ui";
import { HowItWorks } from "@/components/district/visuals";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { TapPicture } from "@/components/district/pictures";
import NotCollected, { useNotCollected } from "@/components/district/NotCollected";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { usePlaceName } from "@/components/services-1/kit";
import { CARD_COLS, Lines } from "@/components/services-2/cards";
import { serviceIcon } from "@/components/services-2/kind-icons";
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
import { useServiceName } from "@/hooks/useServiceName";
import { useUrlQuery } from "@/hooks/useUrlQuery";
import { plainFact, shortFee } from "@/lib/service-facts";

/** The API sends every column; the shared type leaves a few out. */
type Guide = ServiceGuide & { officeLocal?: string | null; onlinePortal?: string | null };

/** A list longer than this gets a search field. */
const SEARCH_FROM = 8;
/** Cards before "Show all". */
const FIRST_SHOWN = 6;

const bold = (c: React.ReactNode) => <strong>{c}</strong>;

function ServicesPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const base = `/${locale}/${state}/${district}`;
  const t = useTranslations("page_services");
  const mt = useModuleText();
  const localName = usePlaceName();
  const serviceName = useServiceName();
  const districtName = useDistrictName(state, district);
  const { missing, why } = useNotCollected("services", state, district);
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
  const found = searchRows(guides, search, (s) => [s.serviceName, s.serviceNameLocal, serviceName(s.serviceName, s.serviceNameLocal), s.category, s.office, s.officeLocal]);
  const list = useShowAll(found, FIRST_SHOWN);

  const open = guides.find((g) => g.id === openId) ?? null;
  const closeSheet = () => {
    setOpenId(null);
    // Drop ?open= so a refresh does not reopen the sheet.
    if (asked) window.history.replaceState(null, "", pathname);
  };
  const openUrl = open ? extUrl(open.onlineUrl) : null;
  // The sheet's title is the name in the page language, the other name under it.
  const openName = open ? localName(open.serviceName, serviceName(open.serviceName, open.serviceNameLocal)) : null;
  const otherName = open && openName ? (openName.text === open.serviceName ? open.serviceNameLocal : open.serviceName) : null;
  /** A time or fee: the plain ones in the page language, the rest as stored. */
  const fact = (text: string | null | undefined): { text: string | null; lang?: string } => {
    const plain = plainFact(text);
    return plain ? { text: t(`facts.${plain.key}`, { range: plain.range }) } : { text: text ?? null, lang: dataLang(text, locale) };
  };
  const officesHref = (office: string) => `${base}/offices?q=${encodeURIComponent(office)}`;

  return (
    <ModulePage>
      <PageHeader
        about={missing ? null : undefined}
        title={mt.label("services")}
        description={
          guides.length > 0
            ? t.rich(online === 0 ? "explainerNone" : online === guides.length ? "explainerAll" : "explainer", { total: guides.length, online, district: districtName, b: bold })
            : missing
              ? why
              : t("description")
        }
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && guides.length === 0 && <NotCollected topic="services" state={state} district={district} rti={false} />}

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
            <CardGrid cols={CARD_COLS}>
              {list.rows.map((s) => {
                const name = localName(s.serviceName, serviceName(s.serviceName, s.serviceNameLocal));
                const other = name.text === s.serviceName ? s.serviceNameLocal : s.serviceName;
                const office = localName(s.office, s.officeLocal);
                const time = fact(s.timeline);
                const fee = shortFee(s.fees);
                const feeText = fact(fee?.text);
                return (
                  <TapPicture
                    key={s.id}
                    media={<IconChip icon={serviceIcon(s.serviceName, s.category)} size={40} />}
                    title={name.text}
                    titleLang={name.lang ?? dataLang(name.text, locale)}
                    local={other}
                    localLang={dataLang(other, locale)}
                    onOpen={() => setOpenId(s.id)}
                  >
                    <Lines
                      rows={[
                        { icon: Building2, text: office.text, lang: office.lang ?? dataLang(office.text, locale) },
                        { icon: Banknote, text: feeText.text && <><span lang={feeText.lang}>{feeText.text}</span>{fee?.more && ` ${t("facts.more")}`}</> },
                        { icon: Clock, ...time },
                        { icon: Laptop, text: extUrl(s.onlineUrl) && online < guides.length && t("list.online") },
                      ]}
                    />
                  </TapPicture>
                );
              })}
            </CardGrid>
          )}
          {list.button}
        </Section>
      )}

      {guides.length > 0 && (
        <>
          <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />
          <Section title={t("usual.title")}>
            <HowItWorks steps={(["docs", "apply", "pay", "collect"] as const).map((k) => ({ title: t(`usual.${k}`) }))} />
          </Section>
          <div style={{ marginTop: 12 }}>
            <Rows>
              <Row media={<IconChip icon={MapPinned} size={36} />} title={t("toOffices.title")} sub={t("toOffices.body")} href={`${base}/offices`} />
            </Rows>
          </div>
        </>
      )}

      <TopicNext locale={locale} state={state} district={district} topic="services" />
      <PageEnd module="services" locale={locale} state={state} district={district} />

      {/* Everything about one guide. */}
      <DetailSheet
        open={!!open}
        onClose={closeSheet}
        icon={open ? serviceIcon(open.serviceName, open.category) : undefined}
        title={openName?.text ?? ""}
        titleLang={openName ? openName.lang ?? dataLang(openName.text, locale) : undefined}
        subtitle={otherName ? <span lang={dataLang(otherName, locale)}>{otherName}</span> : undefined}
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
              {t.rich(openUrl ? "sheet.noteOnline" : "sheet.noteOffice", { office: localName(open.office, open.officeLocal).text, docs: open.documentsNeeded.length, b: bold })}
            </SheetNote>
            <DetailList
              rows={[
                {
                  icon: Building2,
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
                { icon: Banknote, label: t("sheet.fee"), value: fact(open.fees).text, lang: fact(open.fees).lang },
                { icon: Clock, label: t("sheet.time"), value: fact(open.timeline).text, lang: fact(open.timeline).lang },
                {
                  icon: Globe,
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
