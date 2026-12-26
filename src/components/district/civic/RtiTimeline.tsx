/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// What the law gives you after an RTI letter is sent, as three cards joined
// by a line: the reply, the first appeal, the second appeal. Used by "Ask the
// government" and "RTI replies". Text: page_file-rti (tl2…tl4).
"use client";

import { useTranslations } from "next-intl";
import { Landmark, MailCheck, Scale } from "lucide-react";
import { IconChip } from "@/components/district/ui";
import { useSourceName } from "@/hooks/useSourceName";
import { getStateConfig } from "@/lib/constants/state-config";
import s from "./rti-timeline.module.css";

export default function RtiTimeline({ state, district }: { state: string; district: string }) {
  const t = useTranslations("page_file-rti");
  const sourceName = useSourceName();
  const commission = getStateConfig(state, district)?.stateInformationCommission ?? "State Information Commission";
  const steps = [
    { icon: MailCheck, title: t("tl2Title"), body: t("tl2Body") },
    { icon: Scale, title: t("tl3Title"), body: t("tl3Body") },
    {
      icon: Landmark,
      title: t("tl4Title"),
      body: t.rich(commission === "Central Information Commission" ? "tl4BodyCentral" : "tl4Body", { commission: sourceName(commission), b: (c) => <strong>{c}</strong> }),
    },
  ];
  return (
    <ol className={s.line}>
      {steps.map((x) => (
        <li key={x.title} className={s.stop}>
          <span className={s.mark}><IconChip icon={x.icon} size={40} /></span>
          <div className={`ftp-card ${s.card}`}>
            <p className="ftp-title">{x.title}</p>
            <p className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>{x.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
