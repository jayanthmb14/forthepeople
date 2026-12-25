/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Who supports a place, in one card at the end of its page: names as chips,
// a line per level (all India, the state, the district), and the way to join.
"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { HandHeart, Star } from "lucide-react";
import { PictureCard } from "@/components/district/ui";
import { isFoundingBuilder, placeSupporters, type PlacedSupporter } from "@/components/support/placement";
import { publicName } from "@/components/support/public-name";
import { useDistrictName, useFormat, usePlaceText } from "@/i18n/client";
import { TIER_CONFIG } from "@/lib/constants/razorpay-plans";
import { normalizeSocialLink } from "@/lib/social-link";
import s from "./overview.module.css";

export type NamedSupporter = PlacedSupporter & { socialLink?: string | null };

/** Names on one line before "+N more". */
const NAMES = 5;

interface Props {
  /** Undefined while loading. */
  supporters: readonly NamedSupporter[] | undefined;
  stateSlug: string;
  /** Leave out on a state's page. */
  districtSlug?: string;
  allHref: string;
}

export default function SupporterLines({ supporters, stateSlug, districtSlug, allHref }: Props) {
  const t = useTranslations("page_overview.supporters");
  const f = useFormat();
  const locale = useLocale();
  const state = usePlaceText().state(stateSlug);
  const districtName = useDistrictName(stateSlug, districtSlug ?? "");
  const place = districtSlug ? districtName : state;
  const rows = placeSupporters([...(supporters ?? [])]);
  const shown = [
    { label: t("india"), row: rows.india },
    { label: state, row: rows.state },
    ...(districtSlug ? [{ label: districtName, row: rows.district }] : []),
  ].filter(({ row }) => row.named.length + row.anonymous > 0);
  const tier = districtSlug ? "district" : "state";
  const supportHref = `/${locale}/support?tier=${tier}&state=${stateSlug}${districtSlug ? `&district=${districtSlug}` : ""}`;

  const chip = (p: NamedSupporter) => {
    const text = publicName(p.name);
    const href = text ? normalizeSocialLink(p.socialLink ?? null) : null;
    const inner = (
      <>
        {isFoundingBuilder(p) && <Star size={14} aria-hidden />}
        {text ?? t("unnamed")}
        {isFoundingBuilder(p) && <small>{t("founder")}</small>}
      </>
    );
    return href ? (
      <a href={href} target="_blank" rel="nofollow sponsored ugc noopener noreferrer" aria-label={t("profile", { name: p.name })}>{inner}</a>
    ) : (
      <span>{inner}</span>
    );
  };

  return (
    <PictureCard topic="contributors" title={t("title")} href={shown.length > 0 ? allHref : undefined} more={t("all")}>
      {shown.map(({ label, row: { named, anonymous } }) => (
        <div key={label} className={s.givers}>
          <p className={s.small}>{label}</p>
          <ul>
            {named.slice(0, NAMES).map((p) => <li key={p.id}>{chip(p)}</li>)}
            {named.length > NAMES && <li className={s.small}>{t("more", { n: f.number(named.length - NAMES) })}</li>}
            {anonymous > 0 && <li className={s.small}>{t(named.length > 0 ? "anonAnd" : "anon", { n: anonymous })}</li>}
          </ul>
        </div>
      ))}
      {supporters && shown.length === 0 && <p className="ftp-body">{t("none", { place })}</p>}
      <Link href={supportHref} className={s.ask}>
        <HandHeart size={18} aria-hidden />
        {t("support", { place, amount: `₹${f.number(TIER_CONFIG[tier].amount)}` })}
      </Link>
    </PictureCard>
  );
}
