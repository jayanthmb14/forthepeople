/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One dam as a picture: the tank filled as the dam is, beside it the water
// stored and what flows in and out as two bars. A press opens the DamSheet.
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

const FLOW_ICON = { filling: ArrowUp, emptying: ArrowDown, steady: Minus } as const;

/** `day`: the day of this reading, only when it is not the day in the page header. */
export function DamCard({ dam, locale, day, onOpen }: { dam: DamReading; locale: string; day?: string | null; onOpen: () => void }) {
  const t = useTranslations("page_water");
  const f = useFormat();
  const name = namePair(dam.damName, dam.damNameLocal, locale);
  const flow = flowState(dam);
  const tmc = (n: number) => f.number(n, { maximumFractionDigits: 1 });
  const cusecs = (n: number) => t("cusecs", { n: f.number(Math.round(n)) });
  const stored = dam.maxStorage > 0 ? t("storageOf", { stored: tmc(dam.storage), capacity: tmc(dam.maxStorage) }) : t("full", { pct: f.number(dam.storagePct / 100, { style: "percent" }) });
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
        <p className="ftp-body" style={{ marginBottom: 12 }}>
          {t("rowStorage")} <strong style={{ display: "block" }}>{[stored, day].filter(Boolean).join(" · ")}</strong>
        </p>
        <CompareBars
          rows={[
            { label: t("rowInflow"), value: dam.inflow, text: cusecs(dam.inflow) },
            { label: t("rowOutflow"), value: dam.outflow, text: cusecs(dam.outflow) },
          ]}
        />
      </Beside>
    </TapPicture>
  );
}
