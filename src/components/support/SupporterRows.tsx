/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// SupporterRows — supporters as one plain list (/contributors) or as cards (/support):
// the first letters in the colour of their plan (TierArt.tsx), the name, what they support and since when, their message, their link.
// Names, messages and links are shown as each supporter gave them; a phone
// number or an e-mail stored as a name never is (public-name.ts). People
// without a name are counted in one line under the list.
import { useTranslations } from "next-intl";
import { Flag, HandHeart, Map as MapIcon, MapPin, Star, type LucideIcon } from "lucide-react";
import { Initials, Pill } from "@/components/district/ui";
import PlainList from "@/components/site/PlainList";
import { useFormat, usePlaceText } from "@/i18n/client";
import { placeName } from "@/i18n/place-name";
import { getDistrict } from "@/lib/constants/districts";
import { hueClass } from "@/lib/design/hues";
import { normalizeSocialLink } from "@/lib/social-link";
import { isFoundingBuilder, placementLevel } from "./placement";
import { publicName } from "./public-name";
import css from "./supporter-cards.module.css";
import { TIER_HUE, tierOf, type TierKey } from "./tier-look";

/** What a supporter keeps free: a district, a state, all of India; a hand for a gift. */
const KIND_ICON: Record<TierKey, LucideIcon> = { custom: HandHeart, district: MapPin, state: MapIcon, patron: Flag, founder: Star };

export interface SupporterRow {
  id: string;
  name: string;
  amount: number | null;
  /** The level of a gift without a name, sent instead of the sum. */
  amountFrom?: number;
  tier: string;
  badgeLevel?: string | null;
  socialLink: string | null;
  socialPlatform: string | null;
  isRecurring: boolean;
  message: string | null;
  createdAt: string;
  districtName?: string | null;
  districtSlug?: string | null;
  stateName?: string | null;
  stateSlug?: string | null;
}

export default function SupporterRows({ list, first = 8, label, cards }: { list: SupporterRow[]; first?: number; label: string; cards?: boolean }) {
  const t = useTranslations("page_contributors");
  const ts = useTranslations("page_support");
  const tn = useTranslations("page_support-nudge");
  const { number, date, locale } = useFormat();
  const place = usePlaceText();

  /** "Founding Builder", "Mandya champion"; nothing for a plain gift. */
  function kind(c: SupporterRow): string | null {
    if (isFoundingBuilder(c)) return tn("banner_founder");
    if (placementLevel(c) === "india") return tn("banner_patron");
    if (c.tier === "district" && c.districtName) {
      const d = c.stateSlug && c.districtSlug ? getDistrict(c.stateSlug, c.districtSlug) : undefined;
      return t("label.district", { name: d ? placeName(d, locale) : c.districtName });
    }
    if (c.tier === "state" && c.stateName) return t("label.state", { name: place.state(c.stateSlug ?? c.stateName, c.stateName) });
    return null;
  }

  const named = list.filter((c) => publicName(c.name));
  const unnamed = list.length - named.length;

  const rows = named.map((c) => {
    const name = publicName(c.name) ?? "";
    const month = date(c.createdAt, { month: "long", year: "numeric" });
    const link = normalizeSocialLink(c.socialLink);
    return {
      key: c.id,
      hue: TIER_HUE[tierOf(c)],
      name,
      kind: kind(c),
      icon: KIND_ICON[tierOf(c)],
      when: c.isRecurring ? t("monthlySince", { month }) : c.amount ? t("onceAmount", { amount: `₹${number(c.amount)}`, month }) : t("once", { month }),
      badge: c.badgeLevel && ts.has(`badge_${c.badgeLevel}`) ? ts(`badge_${c.badgeLevel}`) : null,
      message: c.message,
      link: link && (
        <a href={link} target="_blank" rel="nofollow sponsored ugc noopener noreferrer" aria-label={t("profileAria", { name })} className="ftp-link">
          {c.socialPlatform && t.has(`social.${c.socialPlatform}`) ? t(`social.${c.socialPlatform}`) : t("social.website")}
        </a>
      ),
    };
  });

  return (
    <>
      {cards && rows.length > 0 && (
        <ul className={css.cards} aria-label={label}>
          {rows.slice(0, first).map((r) => (
            <li key={r.key} className={`ftp-card ftp-edge-top ${hueClass(r.hue)} ${css.card}`}>
              <Initials name={r.name} size={48} />
              <div>
                <h3 className="ftp-title">{r.name}</h3>
                {r.kind && <Pill tone="brand" icon={r.icon}>{r.kind}</Pill>}
                <p className={css.when}>{[r.when, r.badge].filter(Boolean).join(" · ")}</p>
                {r.message && <p className={css.message}>{r.message}</p>}
                {r.link}
              </div>
            </li>
          ))}
        </ul>
      )}
      {!cards && rows.length > 0 && (
        <PlainList
          label={label}
          first={first}
          rows={rows.map((r) => ({
            key: r.key,
            hue: r.hue,
            media: <Initials name={r.name} size={40} />,
            title: r.name,
            text: (
              <>
                {[r.kind, r.when, r.badge].filter(Boolean).join(" · ")}
                {r.message && <p style={{ margin: 0, maxWidth: "72ch" }}>{r.message}</p>}
              </>
            ),
            aside: r.link || undefined,
          }))}
        />
      )}
      {unnamed > 0 && <p className="ftp-source">{ts("unnamed", { n: unnamed })}</p>}
    </>
  );
}
