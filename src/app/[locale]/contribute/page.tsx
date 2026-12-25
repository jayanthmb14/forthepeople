/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// /contribute — "How can I help, today, in five minutes?"
// Six cards: each way to help opens the place where it is done (the feedback
// form, the vote page, GitHub). Text: "page_contribute".
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Code2, Database, Flag, HeartHandshake, Languages, MapPin, Share2 } from "lucide-react";
import { Section } from "@/components/district/ui";
import HueCards from "@/components/site/HueCards";
import HueIcon from "@/components/site/HueIcon";
import SiteHeader from "@/components/site/SiteHeader";
import SitePage from "@/components/site/SitePage";
import styles from "@/components/site/site.module.css";
import type { Hue } from "@/lib/design/hues";
import { sharePreview } from "@/lib/share-preview";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "page_contribute" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...sharePreview({ locale, path: "/contribute", title, description }) };
}

/** Each way to help, and where it is done. "share" needs no page. */
const WAYS: { key: string; icon: typeof Flag; hue: Hue; path?: string; href?: string }[] = [
  { key: "report", icon: Flag, hue: "rose", path: "/feedback?type=wrong_data" },
  { key: "request", icon: MapPin, hue: "orange", path: "/vote-district" },
  { key: "source", icon: Database, hue: "blue", path: "/feedback?type=data_source" },
  { key: "translate", icon: Languages, hue: "violet", path: "/feedback?type=translation" },
  { key: "code", icon: Code2, hue: "slate", href: "https://github.com/jayanthmb14/forthepeople" },
  { key: "share", icon: Share2, hue: "teal" },
];

export default async function ContributePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "page_contribute" });
  return (
    <main id="main-content" tabIndex={-1}>
      <SitePage hue="green">
        <SiteHeader icon={HeartHandshake} title={t("title")} description={t("description", { n: WAYS.length })} />
        <HueCards
          heading="h2"
          label={t("title")}
          cards={WAYS.map((w) => ({
            key: w.key,
            hue: w.hue,
            media: <HueIcon icon={w.icon} size={48} />,
            title: t(`way_${w.key}_title`),
            href: w.href ?? (w.path ? `/${locale}${w.path}` : undefined),
            text: t(`way_${w.key}_desc`),
          }))}
        />
        <Section title={t("openTitle")}>
          <div className={styles.prose}>
            <p>{t("openBody")}</p>
          </div>
        </Section>
      </SitePage>
    </main>
  );
}
