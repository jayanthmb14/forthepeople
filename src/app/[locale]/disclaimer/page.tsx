/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ModulePage } from "@/components/district/ui";
import { LegalBody, LegalEnglishNote, LegalLayout, LegalPageHeader, LegalPoints, LegalSection, LegalSeeAlso } from "@/components/site/LegalSection";
import { sharePreview } from "@/lib/share-preview";

type Props = { params: Promise<{ locale?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale ?? "en";
  const t = await getTranslations({ locale, namespace: "page_disclaimer" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...sharePreview({ locale, path: "/disclaimer", title, description }) };
}

// The point in one sentence, four main points, then the numbered clauses
// beside their list. The legal text is unchanged.
//
// Languages (docs/I18N.md, legal pages): the title, clause headings and
// "See also" links are translated ("page_disclaimer"). The clause text is
// the binding English ("page_disclaimer.body", English only), tagged
// lang="en" on other languages, with a one-line note saying so.

/** Clauses in order; the heading is `s<n>`, the English body `body.s<n>`. */
const CLAUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const;

export default async function DisclaimerPage({ params }: Props) {
  const locale = (await params).locale ?? "en";
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "page_disclaimer" });
  const tags = {
    b: (c: React.ReactNode) => <strong>{c}</strong>,
    mail: (c: React.ReactNode) => (
      <a href="mailto:support@forthepeople.in">
        {c}
      </a>
    ),
    link: (c: React.ReactNode) => (
      <Link href={`/${locale}/contribute`}>
        {c}
      </Link>
    ),
  };

  /** The English clause text for clause n (one or more paragraphs). */
  function clauseBody(n: (typeof CLAUSES)[number]) {
    if (n === 6) {
      return (
        <>
          <p>{t.rich("body.s6a", tags)}</p>
          <p>{t.rich("body.s6b", tags)}</p>
        </>
      );
    }
    if (n === 14) {
      return (
        <>
          <p>{t("body.s14a")}</p>
          <ul>
            <li>{t.rich("body.s14email", tags)}</li>
          </ul>
          <p>{t("body.s14b")}</p>
        </>
      );
    }
    return <p>{t.rich(`body.s${n}`, tags)}</p>;
  }

  return (
    <main id="main-content" tabIndex={-1}>
      <ModulePage>
        <LegalPageHeader icon="disclaimer" title={t("title")} description={t("simple")} lastUpdated="2026-04-16" />
        <LegalPoints label={t("glanceLabel")} items={[t("glance1"), t("glance2"), t("glance3"), t("glance4")]} />
        <LegalLayout clauses={CLAUSES.map((n) => ({ n, title: t(`s${n}`) }))}>
          <LegalEnglishNote />
          {CLAUSES.map((n) => (
            <LegalSection key={n} n={n} title={t(`s${n}`)}>
              <LegalBody>{clauseBody(n)}</LegalBody>
            </LegalSection>
          ))}
          <LegalSeeAlso
            links={[
              { href: `/${locale}/privacy`, label: t("seePrivacy") },
              { href: `/${locale}/about`, label: t("seeAbout") },
            ]}
          />
        </LegalLayout>
      </ModulePage>
    </main>
  );
}
