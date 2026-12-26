/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import ReportButton from "@/components/common/ReportButton";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Script from "next/script";
import { getTranslations } from "next-intl/server";
import DistrictBar from "@/components/district/shell/DistrictBar";
import HueScope from "@/components/district/shell/HueScope";
import { ShellBottom } from "@/components/district/shell/ShellSlots";
import SideMenu from "@/components/layout/SideMenu";
import "./district-shell.css";
import { getDistrict, getState } from "@/lib/constants/districts";
import { generateDistrictMetadata, localName } from "@/lib/seo";
import ScopedMessages from "@/i18n/ScopedMessages";
import PageData from "@/components/providers/PageData";
import { supporterNames } from "@/lib/overview";
import { districtQueries } from "@/lib/page-queries";

type Params = Promise<{ locale: string; state: string; district: string }>;

// Pages hold data, so a running server draws them again every hour. The
// public site is built afresh from the database (docs/RUNBOOKS/STATIC-SITE.md).
export const revalidate = 3600;

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://forthepeople.in";

// The district overview's title and description, in the page's language.
// Module pages and taluk pages override it from their own layouts.
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, state: stateSlug, district: districtSlug } = await params;
  const { title, ...rest } = await generateDistrictMetadata(stateSlug, districtSlug, locale);
  // A plain title here would switch the site's title template off for every
  // page below, so the template is passed on.
  return title ? { ...rest, title: { default: String(title), template: "%s | ForThePeople.in" } } : rest;
}

async function DistrictLayoutContent({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Params;
}) {
  const { locale, state: stateSlug, district: districtSlug } = await params;

  // 404 for non-existent districts
  const stateData = getState(stateSlug);
  const districtData = getDistrict(stateSlug, districtSlug);
  if (!districtData) notFound();
  const ts = await getTranslations({ locale, namespace: "sidebar" });

  // JSON-LD structured data. We are not the district administration, so this
  // describes our page about the district, never a government body.
  const districtUrl = `${BASE_URL}/en/${stateSlug}/${districtSlug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": `${districtData.name} district data`,
    "description": `Public data about ${districtData.name} district${stateData ? `, ${stateData.name}` : ""}`,
    "url": districtUrl,
    "isPartOf": { "@type": "WebSite", "name": "ForThePeople.in", "url": BASE_URL },
    "about": {
      "@type": "AdministrativeArea",
      "name": districtData.name,
      "containedInPlace": stateData ? { "@type": "State", "name": stateData.name } : undefined,
    },
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE_URL },
      { "@type": "ListItem", "position": 2, "name": stateData?.name ?? "Karnataka", "item": `${BASE_URL}/en/${stateSlug}` },
      { "@type": "ListItem", "position": 3, "name": districtData.name, "item": districtUrl },
    ],
  };

  const base = `/${locale}/${stateSlug}/${districtSlug}`;
  const shell = (
    <HueScope className="ftp-dshell">
      <Script
        id="district-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Script
        id="breadcrumb-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      {/* The topics: a side menu from 1024 px, tabs and pills below. A
          district that is not live yet has no topics to open, so neither. */}
      {districtData.active && <SideMenu base={base} stateSlug={stateSlug} districtSlug={districtSlug} />}
      {districtData.active && <DistrictBar locale={locale} stateSlug={stateSlug} districtSlug={districtSlug} />}

      <main
        id="main-content"
        tabIndex={-1}
        className="ftp-dshell-main"
        aria-label={ts("mainAria", { district: localName(locale, districtData) })}
      >
        {children}
        {districtData.active ? <ShellBottom base={base} stateSlug={stateSlug} districtSlug={districtSlug} /> : <ReportButton />}
      </main>
    </HueScope>
  );
  // The menu, the age line, "How we know this" and the supporters have their facts in the page.
  if (!districtData.active) return shell;
  return <PageData queries={[...districtQueries({ locale, state: stateSlug, district: districtSlug }), supporterNames(stateSlug, districtSlug)]}>{shell}</PageData>;
}

export default async function DistrictLayout(props: Parameters<typeof DistrictLayoutContent>[0] & { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  return (
    <ScopedMessages scope="state/district" locale={locale}>
      <DistrictLayoutContent {...props} />
    </ScopedMessages>
  );
}
