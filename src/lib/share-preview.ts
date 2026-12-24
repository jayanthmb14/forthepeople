/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// What a link to a page looks like in WhatsApp, X or a search result: its
// address in every language, its title, one sentence and the shared picture.
//
// Every page passes its own title and description. A page that sets
// `openGraph` by hand loses the picture (Next.js replaces the parent's
// object, it does not merge it), so always use sharePreview():
//
//   return { title, description, ...sharePreview({ locale, path: "/compare", title, description }) };
//
// One picture serves the whole site: src/app/share-image.png/route.tsx, made
// at build time. A picture per page would add thousands of files to the
// published folder (its limit is in scripts/static-site/export.mjs).
import type { Metadata } from "next";
import { getLanguage } from "@/i18n/languages";
import { languageAlternates } from "@/i18n/seo";

export const SHARE_IMAGE = {
  url: "/share-image.png",
  width: 1200,
  height: 630,
  alt: "ForThePeople.in: district data, with its source and date",
};

interface SharePreview {
  locale: string;
  /** Everything after the language, e.g. "" or "/compare". */
  path: string;
  /** Without the site's name: the card shows that on its own line. */
  title: string;
  /** One sentence. */
  description: string;
}

export function sharePreview({ locale, path, title, description }: SharePreview): Pick<Metadata, "alternates" | "openGraph" | "twitter"> {
  const alternates = languageAlternates(path, locale);
  return {
    alternates,
    openGraph: {
      type: "website",
      siteName: "ForThePeople.in",
      locale: getLanguage(locale).intl.replace("-", "_"),
      url: alternates.canonical,
      title,
      description,
      images: [SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE.url] },
  };
}
