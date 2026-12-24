/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// /contribute — "How can I help, today, in five minutes?"
// A plain list: each way to help links to the place where it is done (the
// feedback form, the vote page, GitHub). Text: "page_contribute".
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ModulePage, Section } from "@/components/district/ui";
import PlainList from "@/components/site/PlainList";
import SiteHeader from "@/components/site/SiteHeader";
import styles from "@/components/site/site.module.css";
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
const WAYS: { key: string; path?: string; href?: string }[] = [
  { key: "report", path: "/feedback?type=wrong_data" },
  { key: "request", path: "/vote-district" },
  { key: "source", path: "/feedback?type=data_source" },
  { key: "translate", path: "/feedback?type=translation" },
  { key: "code", href: "https://github.com/jayanthmb14/forthepeople" },
  { key: "share" },
];

export default async function ContributePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "page_contribute" });
  return (
    <main id="main-content" tabIndex={-1}>
      <ModulePage>
        <SiteHeader title={t("title")} description={t("description", { n: WAYS.length })} />
        <PlainList
          label={t("title")}
          rows={WAYS.map((w) => ({
            key: w.key,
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
      </ModulePage>
    </main>
  );
}
