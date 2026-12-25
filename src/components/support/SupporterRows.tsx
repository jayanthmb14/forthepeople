/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// SupporterRows — supporters as one plain list (/support and /contributors):
// the first letters in the colour of their plan (TierArt.tsx), the name, what they support and since when, their message, their link.
// Names, messages and links are shown as each supporter gave them; a phone
// number or an e-mail stored as a name never is (public-name.ts). People
// without a name are counted in one line under the list.
import { useTranslations } from "next-intl";
import { Initials } from "@/components/district/ui";
import PlainList from "@/components/site/PlainList";
import { useFormat, usePlaceText } from "@/i18n/client";
import { placeName } from "@/i18n/place-name";
import { getDistrict } from "@/lib/constants/districts";
import { normalizeSocialLink } from "@/lib/social-link";
import { isFoundingBuilder, placementLevel } from "./placement";
import { publicName } from "./public-name";
import { TIER_HUE, tierOf } from "./tier-look";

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

export default function SupporterRows({ list, first = 8, label }: { list: SupporterRow[]; first?: number; label: string }) {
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

  return (
    <>
      {named.length > 0 && (
        <PlainList
          label={label}
          first={first}
          rows={named.map((c) => {
            const month = date(c.createdAt, { month: "long", year: "numeric" });
            const when = c.isRecurring
              ? t("monthlySince", { month })
              : c.amount
                ? t("onceAmount", { amount: `₹${number(c.amount)}`, month })
                : t("once", { month });
            const badge = c.badgeLevel && ts.has(`badge_${c.badgeLevel}`) ? ts(`badge_${c.badgeLevel}`) : null;
            const link = normalizeSocialLink(c.socialLink);
            return {
              key: c.id,
              hue: TIER_HUE[tierOf(c)],
              media: <Initials name={publicName(c.name) ?? ""} size={40} />,
              title: publicName(c.name),
              text: (
                <>
                  {[kind(c), when, badge].filter(Boolean).join(" · ")}
                  {c.message && <p style={{ margin: 0, maxWidth: "72ch" }}>{c.message}</p>}
                </>
              ),
              aside: link ? (
                <a
                  href={link}
                  target="_blank"
                  rel="nofollow sponsored ugc noopener noreferrer"
                  aria-label={t("profileAria", { name: publicName(c.name) ?? "" })}
                  className="ftp-link"
                >
                  {c.socialPlatform && t.has(`social.${c.socialPlatform}`) ? t(`social.${c.socialPlatform}`) : t("social.website")}
                </a>
              ) : undefined,
            };
          })}
        />
      )}
      {unnamed > 0 && <p className="ftp-source">{ts("unnamed", { n: unnamed })}</p>}
    </>
  );
}
