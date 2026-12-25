/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// StationCard: one police station. The name opens its sheet; the phone
// number calls it. A station without a number gets directions instead.
"use client";

import { ChevronRight, MapPin, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import { IconChip, ToolbarButton } from "@/components/district/ui";
import { telHref } from "@/components/accountability/AccountabilityKit";
import { stationIcon } from "./station-icon";
import s from "./station.module.css";

export function StationCard({ name, address, phone, maps, onOpen }: { name: string; address?: string | null; phone?: string | null; maps: string; onOpen: () => void }) {
  const t = useTranslations("page_police");
  const tel = telHref(phone);
  return (
    <li className={`ftp-card ${s.card}`}>
      <button type="button" className={s.head} aria-haspopup="dialog" onClick={onOpen}>
        <IconChip icon={stationIcon(name)} size={40} />
        <span className={s.text} lang="en">
          <span className="ftp-title">{name}</span>
          {address && <span className={s.address}>{address}</span>}
        </span>
        <ChevronRight size={16} aria-hidden className={s.end} />
      </button>
      <span className={s.action}>
        {tel && phone ? (
          <ToolbarButton icon={Phone} href={tel} ariaLabel={t("helpCallAria", { name, number: phone })}>{phone}</ToolbarButton>
        ) : (
          <ToolbarButton icon={MapPin} href={maps} external ariaLabel={t("directionsTo", { name })}>{t("directions")}</ToolbarButton>
        )}
      </span>
    </li>
  );
}
