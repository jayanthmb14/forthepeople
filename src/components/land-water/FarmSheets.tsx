/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Farm & soil: the two detail sheets.
//    AdvisorySheet  one crop advisory in full (the reader's language first
//                   when the source has it), and the free number to ask more
//    SoilSheet      one village's soil report
// Advisory text, crop and village names are data and stay as published.
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { FileCheck, FlaskConical, Leaf, Sprout, Wheat } from "lucide-react";
import type { AgriAdvisory, SoilHealth } from "@/hooks/useRealtimeData";
import { useFormat } from "@/i18n/client";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { ActionLink, SheetBlock, SheetNote, SheetSmall, telHref } from "@/components/services-2/kit";
import { cropIcon } from "@/components/land-water/crop-icon";
import { AUTO_NPK_LINE, PH_ACIDIC_BELOW, PH_ALKALINE_ABOVE, nutrientLevel, phBand } from "@/lib/civic/soil";
import { scriptLang } from "@/lib/utils/script-lang";

/** Kisan Call Centre, Ministry of Agriculture & Farmers Welfare (toll-free). */
export const KCC_NUMBER = "1800-180-1551";
export const SHC_URL = "https://soilhealth.dac.gov.in";

/** The advisory text in reading order: the reader's language first when the source has it. */
function adviceTexts(a: AgriAdvisory, locale: string): Array<{ text: string; lang?: string }> {
  const local = a.advisoryLocal?.trim();
  if (local && scriptLang(local) === locale) return [{ text: local, lang: scriptLang(local) }, { text: a.advisory, lang: "en" }];
  return local ? [{ text: a.advisory }, { text: local, lang: scriptLang(local) }] : [{ text: a.advisory }];
}

export function AdvisorySheet({
  advisory: a,
  locale,
  topicLabel,
  onClose,
}: {
  advisory: AgriAdvisory;
  locale: string;
  topicLabel: (category: string) => string;
  onClose: () => void;
}) {
  const t = useTranslations("page_farm");
  const f = useFormat();
  const week = f.date(a.weekOf, { day: "numeric", month: "long", year: "numeric" });
  return (
    <DetailSheet
      open
      onClose={onClose}
      icon={cropIcon(a.crop)}
      title={a.crop}
      subtitle={t("adviceSub", { date: week, topic: topicLabel(a.category) })}
      footer={<ActionLink href={telHref(KCC_NUMBER)} primary>{t("callKcc")}</ActionLink>}
    >
      {adviceTexts(a, locale).map((x, i) => (
        <p key={i} lang={x.lang} className="ftp-body" style={{ whiteSpace: "pre-line" }}>{x.text}</p>
      ))}
      <DetailList
        rows={[
          { label: t("rowCrop"), value: a.cropLocal && a.cropLocal !== a.crop ? a.cropLocal : null, lang: scriptLang(a.cropLocal) },
          { label: t("rowSource"), value: a.source },
        ]}
      />
    </DetailSheet>
  );
}

export function SoilSheet({ soil: s, onClose }: { soil: SoilHealth; onClose: () => void }) {
  const t = useTranslations("page_farm");
  const f = useFormat();
  const ph = s.pH ?? null;
  const level = (value: string | null | undefined) => {
    const lv = nutrientLevel(value);
    return lv ? t(`level.${lv}`) : value || null;
  };
  const village = s.villageName ?? t("villageUnnamed");
  return (
    <DetailSheet
      open
      onClose={onClose}
      icon={FlaskConical}
      title={village}
      subtitle={s.testedAt ? t("testedOn", { date: f.date(s.testedAt, { day: "numeric", month: "long", year: "numeric" }) }) : t("soilSubNoDate")}
      footer={<ActionLink href={SHC_URL} primary newTab>{t("openShc")}</ActionLink>}
    >
      {ph !== null && (
        <SheetNote>
          {t.rich("soilSentence", {
            b: (c) => <strong>{c}</strong>,
            village,
            band: phBand(ph),
            ph: f.number(ph, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
          })}
        </SheetNote>
      )}
      <DetailList
        rows={[
          { icon: Leaf, label: t("nutrient.nitrogen"), value: level(s.nitrogen) },
          { icon: Sprout, label: t("nutrient.phosphorus"), value: level(s.phosphorus) },
          { icon: Wheat, label: t("nutrient.potassium"), value: level(s.potassium) },
          { icon: FlaskConical, label: t("organicCarbon"), value: level(s.organicCarbon) },
          { icon: FileCheck, label: t("rowSource"), value: s.source },
        ]}
      />
      {s.recommendation && !AUTO_NPK_LINE.test(s.recommendation) && (
        <SheetBlock title={t("recommendation")}>
          <p className="ftp-body">{s.recommendation}</p>
        </SheetBlock>
      )}
      {ph !== null && <SheetSmall>{t("phBandsHelp", { low: f.number(PH_ACIDIC_BELOW), high: f.number(PH_ALKALINE_ABOVE) })}</SheetSmall>}
    </DetailSheet>
  );
}
