/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One dam as a picture: the tank filled as the dam is, beside it how
// full it was before and what flows in and out as two bars. The water stored
// in TMC ft is in the DamSheet, which a press opens.
// Callers pass a reading that went through shownReading (one name, one
// rounded per cent). Words come from "page_water".
"use client";

import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { DamReading } from "@/hooks/useRealtimeData";
import { useFormat } from "@/i18n/client";
import { Pill } from "@/components/district/ui";
import { Beside, TapPicture } from "@/components/district/pictures";
import { CompareBars, WaterTank } from "@/components/district/visuals";
import { flowState } from "./dam-data";
import { namePair } from "./visuals";

/** 1 cubic foot is 28.3168 litres. */
const LITRES_PER_CUSEC = 28.3168;

const FLOW_ICON = { filling: ArrowUp, emptying: ArrowDown, steady: Minus } as const;

/** `day`: the day of this reading, only when it is not the day in the page header. */
export function DamCard({
  dam,
  locale,
  day,
  before,
  onOpen,
}: {
  dam: DamReading;
  locale: string;
  day?: string | null;
  /** The oldest stored reading: how full, and its day as text. */
  before?: { pct: number; day: string } | null;
  onOpen: () => void;
}) {
  const t = useTranslations("page_water");
  const f = useFormat();
  const name = namePair(dam.damName, dam.damNameLocal, locale);
  const flow = flowState(dam);
  const cusecs = (n: number) => t("cusecs", { n: f.number(Math.round(n)) });
  const percent = (n: number) => f.number(n / 100, { style: "percent" });
  // To the nearest hundred: the reading itself is a whole number of cusecs.
  const litres = Math.round((dam.inflow * LITRES_PER_CUSEC) / 100) * 100;
  return (
    <TapPicture
      title={name.primary}
      titleLang={name.primaryLang}
      local={name.secondary}
      localLang={name.secondaryLang}
      badge={<Pill tone="brand" icon={FLOW_ICON[flow]}>{t(`state.${flow}`)}</Pill>}
      onOpen={onOpen}
    >
      <Beside picture={<WaterTank pct={dam.storagePct} label={name.primary} caption={false} width={104} height={124} />}>
        {/* The tank says how full it is now. */}
        {(day || before) && (
          <p className="ftp-body" style={{ marginBottom: 12 }}>
            {day && <strong style={{ display: "block" }}>{t("full", { pct: percent(dam.storagePct) })} · {day}</strong>}
            {before && t("before", { day: before.day, pct: percent(before.pct) })}
          </p>
        )}
        <CompareBars
          rows={[
            { label: t("rowInflow"), value: dam.inflow, text: cusecs(dam.inflow) },
            { label: t("rowOutflow"), value: dam.outflow, text: cusecs(dam.outflow) },
          ]}
        />
        {litres > 0 && <p className="ftp-label" style={{ marginTop: 8, fontWeight: 400 }}>{t("litres", { n: f.number(litres) })}</p>}
      </Beside>
    </TapPicture>
  );
}
