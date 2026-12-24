/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Who supports a place, in one small block at the end of its page: a line of
// names per level (all India, the state, the district) and two links.
"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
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

  const name = (p: NamedSupporter) => {
    const text = publicName(p.name);
    const href = text ? normalizeSocialLink(p.socialLink ?? null) : null;
    return (
      <>
        {href ? (
          <a href={href} target="_blank" rel="nofollow sponsored ugc noopener noreferrer" aria-label={t("profile", { name: p.name })}>{text}</a>
        ) : (
          (text ?? t("unnamed"))
        )}
        {isFoundingBuilder(p) && ` (${t("founder")})`}
      </>
    );
  };

  return (
    <section className={s.supporters} aria-labelledby="supported-by">
      <h2 id="supported-by">{t("title")}</h2>
      {shown.map(({ label, row: { named, anonymous } }) => (
        <p key={label} className={s.note}>
          {label}:{" "}
          {named.slice(0, NAMES).map((p, i) => <span key={p.id}>{i > 0 && ", "}{name(p)}</span>)}
          {named.length > NAMES && `, ${t("more", { n: f.number(named.length - NAMES) })}`}
          {anonymous > 0 && ` ${t(named.length > 0 ? "anonAnd" : "anon", { n: anonymous })}`}
        </p>
      ))}
      {supporters && shown.length === 0 && <p className={s.note}>{t("none", { place })}</p>}
      <p className={s.links}>
        {shown.length > 0 && <Link href={allHref} className="ftp-link">{t("all")}</Link>}
        <Link href={supportHref} className="ftp-link">
          {t("support", { place, amount: `₹${f.number(TIER_CONFIG[tier].amount)}` })}
        </Link>
      </p>
    </section>
  );
}
