/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// NationalSupporters — "Supported across India by Asha, Founding Builder …",
// one quiet line. The support page promises the Founding Builder "your name
// first, on every page", so this line stands on the pages that have no
// supporters list of their own (home, prices). Nothing while loading or when
// there is nobody. Data: gifts of ₹9,999 and up (type=top-tier).
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { normalizeSocialLink } from "@/lib/social-link";
import { isFoundingBuilder, placeSupporters, type PlacedSupporter } from "./placement";
import { publicName } from "./public-name";

interface TopSupporter extends PlacedSupporter {
  socialLink: string | null;
}

export default function NationalSupporters() {
  const t = useTranslations("page_support");
  const [list, setList] = useState<TopSupporter[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/data/contributors?type=top-tier&limit=12")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { contributors?: TopSupporter[] } | null) => {
        if (!cancelled && Array.isArray(d?.contributors)) setList(d.contributors);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const named = placeSupporters(list).india.named.filter((s) => publicName(s.name));
  if (named.length === 0) return null;
  return (
    <p className="ftp-body" style={{ marginTop: 24, color: "var(--ftp-text-2)" }}>
      {t("national_title")}{" "}
      {named.map((s, i) => {
        const href = normalizeSocialLink(s.socialLink);
        return (
          <span key={s.id}>
            {i > 0 && "; "}
            {href ? (
              <a href={href} target="_blank" rel="nofollow sponsored ugc noopener noreferrer">{publicName(s.name)}</a>
            ) : (
              <strong>{publicName(s.name)}</strong>
            )}
            , {isFoundingBuilder(s) ? t("banner_founder") : t("banner_patron")}
          </span>
        );
      })}
    </p>
  );
}
