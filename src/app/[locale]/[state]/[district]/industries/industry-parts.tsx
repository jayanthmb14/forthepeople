/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Local industries — the sheet of one listed place (every stored detail,
// its source, Call and Directions) and of one sugar factory (its crushing
// seasons and the money owed to farmers). Detail keys we know get a
// translated label and number formatting; any other key is shown with its own
// name, as published. Words live in "page_industries".
"use client";

import React from "react";
import { Factory } from "lucide-react";
import { useTranslations } from "next-intl";
import { DetailSheet, DetailList } from "@/components/district/DetailSheet";
import { useFormat } from "@/i18n/client";
import { useMoney } from "@/components/money/useMoney";
import { sourceParts } from "@/components/money/TapCard";
import { ActionLink, SheetBlock, SheetNote, telHref } from "@/components/services-2/kit";
import { placeLine } from "@/lib/place-line";
import { industryIcon } from "./industry-icon";
import type { SugarFactory } from "@/hooks/useRealtimeData";

export interface LocalIndustry {
  id: string;
  name: string;
  nameLocal?: string | null;
  category?: string | null;
  location?: string | null;
  taluk?: string | null;
  type?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  source?: string | null;
  details?: Record<string, unknown> | null;
}

/** A factory row as the API sends it (seasons carry a few more fields than the hook type). */
export type FactoryRow = Omit<SugarFactory, "seasonData"> & {
  latitude?: number | null;
  longitude?: number | null;
  seasonData: Array<
    SugarFactory["seasonData"][number] & { crushingStarted?: string | null; crushingEnded?: string | null; source?: string | null }
  >;
};

export const CRORE = 10_000_000;

/** "IT Park" → "itpark" (message key for a glossary word). */
export const glossKey = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");

/** Short forms that keep their capitals inside a stored code. */
const SHORT_FORMS = /\b(it|psu|sez|bpo|msme)\b/gi;

/** "CULTURAL_INDUSTRY" → "Cultural industry", "IT_PARK" → "IT park"; short codes ("IT", "SEZ") and normal text stay. */
export function readableKind(s: string): string {
  if (!/^[A-Z][A-Z_]{4,}$/.test(s)) return s;
  const words = s.toLowerCase().replace(/_/g, " ").replace(SHORT_FORMS, (w) => w.toUpperCase());
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A positive number from a details field ("8,00,000", 800000), or null. */
export function numeric(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v.replace(/[,+\s]/g, "")) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function visitorsOf(p: LocalIndustry): number | null {
  return numeric(p.details?.visitorsPerYear) ?? numeric(p.details?.visitors_annual);
}
export function companiesOf(p: LocalIndustry): number | null {
  return numeric(p.details?.companies);
}

/** Translated glossary word (category, factory type, season status), else the text as published. */
export function useGloss() {
  const t = useTranslations("page_industries");
  const f = useFormat();
  return (group: "cat" | "factoryType" | "seasonStatus", raw: string | null | undefined, fallback?: (s: string) => string) => {
    if (!raw) return "";
    const key = `${group}.${glossKey(raw)}`;
    if (f.locale !== "en" && t.has(key)) return t(key);
    return fallback ? fallback(raw) : readableKind(raw);
  };
}

/** Google Maps link for a map point, or null. */
function mapsUrl(lat?: number | null, lng?: number | null): string | null {
  if (typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

/** Detail keys we show elsewhere or never show (bookkeeping fields from data scripts). */
const SKIP_KEYS = new Set([
  "description", "phone", "filledFields", "missingPhones", "createdVia", "patchedFields", "fromTier", "toTier",
  "hasData", "dupeRemoved", "removed", "reason", "missing", "results", "message",
  // How many people work there: every stored count is a round typed estimate
  // without a link (Bollywood 5,00,000; the Calcutta Stock Exchange 5,000,
  // though it has not traded since 2013).
  "employees", "employmentEstimate",
]);

/** Keys with a translated label (page_industries.dk.<key>). */
const KNOWN_KEYS = new Set([
  "established", "founded", "built", "area", "area_acres", "area_sqft", "companies",
  "developer", "anchor_tenants", "keyTenants", "annual_revenue_cr", "revenue_cr", "revenue", "visitors_annual",
  "visitorsPerYear", "entry_fee", "entry_fee_adult", "entry_adult", "entryfee", "builtUpArea", "products", "sectors",
  "major_sectors", "exports_usd_mn", "exports_usd_bn", "export_countries", "style", "height_ft", "illumination_days", "tier",
]);

/** "annual_revenue_cr" → "Annual revenue cr" for keys without a label. */
function humanKey(k: string): string {
  const s = k.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Every stored detail as DetailList rows: known keys translated and formatted, others as published. */
function useDetailRows() {
  const t = useTranslations("page_industries");
  const m = useMoney();
  return (details: Record<string, unknown> | null | undefined) => {
    const rows: { label: React.ReactNode; value: React.ReactNode; lang?: string }[] = [];
    for (const [k, raw] of Object.entries(details ?? {})) {
      // A zero is "not reported", not a figure ("Revenue ₹0 Cr" for Infosys Mysuru).
      if (SKIP_KEYS.has(k) || raw === null || raw === undefined || raw === "" || raw === 0) continue;
      if (typeof raw === "object" && !Array.isArray(raw)) continue;
      const known = KNOWN_KEYS.has(k);
      const n = typeof raw === "number" ? raw : null;
      let value: React.ReactNode;
      if (Array.isArray(raw)) value = raw.join(", ");
      else if (n !== null && /_cr$/.test(k)) value = m.crore(n, n < 100 ? 1 : 0);
      else if (n !== null && /^(established|founded|built)$/.test(k)) value = String(n);
      else if (n !== null) value = m.num(n);
      else value = String(raw);
      rows.push({ label: known ? t(`dk.${k}`) : humanKey(k), value, lang: typeof raw === "string" && !known ? "en" : undefined });
    }
    return rows;
  };
}

function SheetActions({ phone, map }: { phone: string | null; map: string | null }) {
  const t = useTranslations("page_industries");
  if (!phone && !map) return null;
  return (
    <>
      {phone && <ActionLink href={telHref(phone)} primary>{t("sheet.call")}</ActionLink>}
      {map && <ActionLink href={map} primary={!phone} newTab>{t("sheet.directions")}</ActionLink>}
    </>
  );
}

export function IndustrySheet({ p, onClose }: { p: LocalIndustry | null; onClose: () => void }) {
  const t = useTranslations("page_industries");
  const gloss = useGloss();
  const detailRows = useDetailRows();
  if (!p) return null;
  const description = typeof p.details?.description === "string" ? p.details.description : null;
  const phone = typeof p.details?.phone === "string" ? p.details.phone : null;
  const map = mapsUrl(p.latitude, p.longitude);
  const src = sourceParts(p.source);
  return (
    <DetailSheet
      open
      onClose={onClose}
      icon={industryIcon(p)}
      title={p.name}
      titleLang="en"
      subtitle={[gloss("cat", p.category), p.type && p.type !== p.category ? gloss("cat", p.type) : null].filter(Boolean).join(" · ")}
      footer={phone || map ? <SheetActions phone={phone} map={map} /> : undefined}
    >
      {description && <SheetNote lang="en">{description}</SheetNote>}
      <DetailList
        rows={[
          { label: t("sheet.localName"), value: p.nameLocal && p.nameLocal !== p.name ? p.nameLocal : null },
          { label: t("sheet.location"), value: placeLine(p.location, p.taluk) || null },
          { label: t("sheet.phone"), value: phone },
          ...detailRows(p.details),
          {
            label: t("sheet.source"),
            value: src.url ? <a href={src.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ftp-brand)" }}>{src.name}</a> : src.name,
          },
        ]}
      />
    </DetailSheet>
  );
}

/** "completed" → "Completed" (status words arrive in lower case). */
export function sentenceCase(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s;
}

export function FactorySheet({ f: fac, onClose }: { f: FactoryRow | null; onClose: () => void }) {
  const t = useTranslations("page_industries");
  const fmt = useFormat();
  const m = useMoney();
  const gloss = useGloss();
  if (!fac) return null;
  const map = mapsUrl(fac.latitude, fac.longitude);
  const date = (iso?: string | null) => (iso ? fmt.date(iso, { day: "numeric", month: "short", year: "numeric" }) : null);
  return (
    <DetailSheet
      open
      onClose={onClose}
      icon={Factory}
      title={fac.name}
      titleLang="en"
      subtitle={[gloss("factoryType", fac.type), placeLine(fac.location, fac.taluk)].filter(Boolean).join(" · ")}
      footer={fac.phone || map ? <SheetActions phone={fac.phone || null} map={map} /> : undefined}
    >
      <DetailList
        rows={[
          { label: t("sheet.localName"), value: fac.nameLocal && fac.nameLocal !== fac.name ? fac.nameLocal : null },
          { label: t("sugar.sheet.capacity"), value: fac.capacity ? t("sugar.sheet.capacityValue", { n: m.num(fac.capacity) }) : null },
          { label: t("sheet.phone"), value: fac.phone || null },
        ]}
      />
      {fac.seasonData.map((s) => (
        <SheetBlock key={s.id} title={t("season", { season: s.season })}>
          <DetailList
            rows={[
              { label: t("sugar.sheet.status"), value: s.status ? gloss("seasonStatus", s.status, sentenceCase) : null },
              // A season without a figure has no row: "nothing owed" is said only for a recorded zero.
              { label: t("sugar.sheet.arrears"), value: s.totalArrears == null ? null : s.totalArrears > 0 ? m.crore(s.totalArrears / CRORE, 2) : t("sugar.paid") },
              { label: t("sugar.sheet.farmers"), value: s.farmersCount ? m.num(s.farmersCount) : null },
              { label: t("sugar.sheet.cane"), value: s.totalCaneCrushed ? t("units.tonnes", { n: m.num(s.totalCaneCrushed) }) : null },
              { label: t("sugar.sheet.sugar"), value: s.sugarProduced ? t("units.tonnes", { n: m.num(s.sugarProduced) }) : null },
              { label: t("sugar.sheet.recovery"), value: s.recoveryPct ? `${fmt.number(s.recoveryPct, { maximumFractionDigits: 2 })}%` : null },
              // Per quintal, the unit FRP is fixed in (PIB, 2024-25: Rs 340/quintal).
              { label: t("sugar.sheet.frp"), value: s.frpRate ? m.rupees(s.frpRate) : null },
              { label: t("sugar.sheet.sap"), value: s.sapRate ? m.rupees(s.sapRate) : null },
              { label: t("sugar.sheet.started"), value: date(s.crushingStarted) },
              { label: t("sugar.sheet.ended"), value: date(s.crushingEnded) },
              { label: t("sheet.source"), value: s.source || null },
            ]}
          />
        </SheetBlock>
      ))}
    </DetailSheet>
  );
}
