/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Everything the state portal says about one dam: how full, the water level,
// the flows, the river, the day of the reading. How the storage changed is
// the chart on the page. Words come from "page_water".
"use client";

import { useTranslations } from "next-intl";
import type { DamReading } from "@/hooks/useRealtimeData";
import { useFormat } from "@/i18n/client";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { ActionLink, SheetSmall } from "@/components/services-2/kit";
import { namePair } from "./visuals";

export function DamSheet({
  dam,
  locale,
  river,
  portal,
  onClose,
}: {
  /** The dam's newest reading, or null when closed. */
  dam: DamReading | null;
  locale: string;
  /** River name from the dam registry, when known. */
  river?: string | null;
  /** Where the reading comes from (state water portal), for the main action. */
  portal?: { name: string; href: string } | null;
  onClose: () => void;
}) {
  const t = useTranslations("page_water");
  const f = useFormat();
  if (!dam) return null;

  const n = namePair(dam.damName, dam.damNameLocal, locale);
  const tmc = (v: number) => f.number(v, { maximumFractionDigits: 2 });
  const feet = (v: number) => f.number(v, { maximumFractionDigits: 1 });
  return (
    <DetailSheet
      open
      onClose={onClose}
      title={n.primary}
      titleLang={n.primaryLang}
      subtitle={n.secondary ? <span lang={n.secondaryLang}>{n.secondary}</span> : undefined}
      footer={portal ? <ActionLink href={portal.href} primary newTab>{t("openPortal", { portal: portal.name })}</ActionLink> : undefined}
    >
      <DetailList
        rows={[
          { label: t("rowFull"), value: f.number(dam.storagePct / 100, { style: "percent" }) },
          { label: t("rowStorage"), value: dam.maxStorage > 0 ? t("storageOf", { stored: tmc(dam.storage), capacity: tmc(dam.maxStorage) }) : null },
          {
            label: t("rowLevel"),
            value: !(dam.waterLevel > 0)
              ? null
              : dam.maxLevel > 0
                ? t("levelOf", { level: feet(dam.waterLevel), max: feet(dam.maxLevel) })
                : t("levelFt", { level: feet(dam.waterLevel) }),
          },
          { label: t("rowInflow"), value: t("cusecs", { n: f.number(Math.round(dam.inflow)) }) },
          { label: t("rowOutflow"), value: t("cusecs", { n: f.number(Math.round(dam.outflow)) }) },
          { label: t("rowRiver"), value: river ?? null },
          // The portal gives each reading a day, not a time.
          { label: t("rowReading"), value: f.date(dam.recordedAt, { day: "numeric", month: "short", year: "numeric" }) },
          { label: t("rowSource"), value: dam.source },
        ]}
      />
      <SheetSmall>{t("unitsHelp", { litres: f.number(2832) })}</SheetSmall>
    </DetailSheet>
  );
}
