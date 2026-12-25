/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * DPDP Act 2023 Compliant Privacy Policy
 */

import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ModulePage } from "@/components/district/ui";
import {
  LegalBody,
  LegalEnglishNote,
  LegalLayout,
  LegalPageHeader,
  LegalPoints,
  LegalSection,
  LegalSeeAlso,
  LegalTable,
} from "@/components/site/LegalSection";
import { sharePreview } from "@/lib/share-preview";

type Props = { params: Promise<{ locale?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale ?? "en";
  const t = await getTranslations({ locale, namespace: "page_privacy" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...sharePreview({ locale, path: "/privacy", title, description }) };
}

// The point in one sentence, four main points, then the numbered clauses
// beside their list. The legal text is unchanged.
//
// Languages (docs/I18N.md, legal pages): the title, clause headings, table
// headings and captions and "See also" links are translated
// ("page_privacy"). The policy text itself is the binding English
// ("page_privacy.body", English only), tagged lang="en" on other languages,
// with a one-line note saying so. Service names are proper nouns.

/** Clause numbers; the heading of clause n is `s<n>`. */
const CLAUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const;

/** Processors / services named in clauses 8 and 12 (proper nouns), with their privacy pages. */
const SERVICES: { key: string; name: string; policyUrl: string; policyLabel: string }[] = [
  { key: "cloudflare", name: "Cloudflare", policyUrl: "https://www.cloudflare.com/privacypolicy/", policyLabel: "cloudflare.com/privacypolicy" },
  { key: "github", name: "GitHub", policyUrl: "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement", policyLabel: "docs.github.com/privacy" },
  { key: "razorpay", name: "Razorpay", policyUrl: "https://razorpay.com/privacy/", policyLabel: "razorpay.com/privacy" },
  { key: "neon", name: "Neon", policyUrl: "https://neon.tech/privacy-policy", policyLabel: "neon.tech/privacy-policy" },
  { key: "plausible", name: "Plausible", policyUrl: "https://plausible.io/data-policy", policyLabel: "plausible.io/data-policy" },
  { key: "resend", name: "Resend", policyUrl: "https://resend.com/legal/privacy-policy", policyLabel: "resend.com/legal/privacy-policy" },
  { key: "sentry", name: "Sentry", policyUrl: "https://sentry.io/privacy/", policyLabel: "sentry.io/privacy" },
];

export default async function PrivacyPage({ params }: Props) {
  const locale = (await params).locale ?? "en";
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "page_privacy" });
  const tags = {
    b: (c: React.ReactNode) => <strong>{c}</strong>,
    mail: (c: React.ReactNode) => (
      <a href="mailto:support@forthepeople.in">
        {c}
      </a>
    ),
    site: (c: React.ReactNode) => (
      <a href="https://forthepeople.in">
        {c}
      </a>
    ),
    gh: (c: React.ReactNode) => (
      <a href="https://github.com/jayanthmb14/forthepeople" target="_blank" rel="noopener noreferrer">
        {c}
      </a>
    ),
  };
  const rich = (key: string) => t.rich(`body.${key}`, tags);
  // Table cells hold the English policy text; tag them for screen readers.
  const enLang = locale === "en" ? undefined : "en";
  const rows = (prefix: string, ids: string[], cols: string[]) =>
    ids.map((id) => Object.fromEntries(cols.map((c) => [c, <span key={c} lang={enLang}>{t(`body.${prefix}.${id}.${c}`)}</span>])));

  return (
    <main id="main-content" tabIndex={-1}>
      <ModulePage>
        <LegalPageHeader icon="privacy" title={t("title")} description={t("simple")} lastUpdated="2026-12-24" />
        <LegalPoints label={t("glanceLabel")} items={[t("glance1"), t("glance2"), t("glance3"), t("glance4")]} />
        <LegalLayout clauses={CLAUSES.map((n) => ({ n, title: t(`s${n}`) }))}>
          <LegalEnglishNote />

          <LegalSection n={1} title={t("s1")}>
            <LegalBody>
              <p>{rich("s1a")}</p>
              <p>{t("body.s1b")}</p>
              <p>
                {t("body.s1operator")}
                <br />
                {rich("s1contact")}
              </p>
            </LegalBody>
          </LegalSection>

          <LegalSection n={2} title={t("s2")}>
            <LegalTable
              caption={t("t2Caption")}
              columns={[
                { key: "data", label: t("t2Data") },
                { key: "what", label: t("t2What") },
                { key: "purpose", label: t("t2Purpose") },
                { key: "basis", label: t("t2Basis") },
              ]}
              rows={rows("t2", ["r1", "r2", "r3", "r4", "r5", "r6", "r7"], ["data", "what", "purpose", "basis"])}
            />
          </LegalSection>

          <LegalSection n={3} title={t("s3")}>
            <LegalBody>
              <ul>
                {["n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8"].map((id) => (
                  <li key={id}>{t(`body.s3.${id}`)}</li>
                ))}
              </ul>
              <p>
                <strong>{t("body.s3.noSale")}</strong>
              </p>
            </LegalBody>
          </LegalSection>

          <LegalSection n={4} title={t("s4")}>
            <LegalTable
              caption={t("t4Caption")}
              columns={[
                { key: "data", label: t("t4Data") },
                { key: "howLong", label: t("t4HowLong") },
                { key: "why", label: t("t4Why") },
              ]}
              rows={rows("t4", ["r1", "r2", "r3", "r4", "r5", "r6"], ["data", "howLong", "why"])}
            />
          </LegalSection>

          <LegalSection n={5} title={t("s5")}>
            <LegalBody>
              <p>{t("body.s5.intro")}</p>
              <ul>
                {["r1", "r2", "r3", "r4", "r5", "r6"].map((id) => (
                  <li key={id}>{rich(`s5.${id}`)}</li>
                ))}
              </ul>
              <p>{rich("s5.how")}</p>
            </LegalBody>
          </LegalSection>

          <LegalSection n={6} title={t("s6")}>
            <LegalBody>
              <p>{t("body.s6.intro")}</p>
              <ul>
                {["name", "role", "email", "time"].map((id) => (
                  <li key={id}>{rich(`s6.${id}`)}</li>
                ))}
              </ul>
            </LegalBody>
          </LegalSection>

          <LegalSection n={7} title={t("s7")}>
            <LegalBody>
              <p>{rich("s7a")}</p>
              <p>{t("body.s7b")}</p>
            </LegalBody>
          </LegalSection>

          <LegalSection n={8} title={t("s8")}>
            <LegalBody>
              <p>{t("body.s8intro")}</p>
            </LegalBody>
            <LegalTable
              caption={t("t8Caption")}
              columns={[
                { key: "processor", label: t("t8Processor") },
                { key: "purpose", label: t("t8Purpose") },
                { key: "location", label: t("t8Location") },
              ]}
              rows={SERVICES.map((s) => ({
                processor: s.name,
                purpose: <span lang={enLang}>{t(`body.t8.${s.key}.purpose`)}</span>,
                location: <span lang={enLang}>{t(`body.t8.${s.key}.location`)}</span>,
              }))}
            />
            <LegalBody>
              <p>{t("body.s8outro")}</p>
            </LegalBody>
          </LegalSection>

          <LegalSection n={9} title={t("s9")}>
            <LegalBody>
              <p>{t("body.s9.intro")}</p>
              <ul>
                {["i1", "i2", "i3"].map((id) => (
                  <li key={id}>{t(`body.s9.${id}`)}</li>
                ))}
              </ul>
              <p>{t("body.s9.outro")}</p>
            </LegalBody>
          </LegalSection>

          <LegalSection n={10} title={t("s10")}>
            <LegalBody>
              <ul>
                {["i1", "i2", "i3", "i4", "i5", "i6"].map((id) => (
                  <li key={id}>{t(`body.s10.${id}`)}</li>
                ))}
              </ul>
            </LegalBody>
          </LegalSection>

          <LegalSection n={11} title={t("s11")}>
            <LegalBody>
              <p>{rich("s11")}</p>
            </LegalBody>
          </LegalSection>

          <LegalSection n={12} title={t("s12")}>
            <LegalTable
              caption={t("t12Caption")}
              columns={[
                { key: "service", label: t("t12Service") },
                { key: "purpose", label: t("t12Purpose") },
                { key: "policy", label: t("t12Policy") },
              ]}
              rows={SERVICES.map((s) => ({
                service: s.name,
                purpose: <span lang={enLang}>{t(`body.t12.${s.key}`)}</span>,
                policy: (
                  <a href={s.policyUrl} target="_blank" rel="noopener noreferrer">
                    {s.policyLabel}
                  </a>
                ),
              }))}
            />
          </LegalSection>

          <LegalSection n={13} title={t("s13")}>
            <LegalBody>
              <p>{t("body.s13")}</p>
            </LegalBody>
          </LegalSection>

          <LegalSection n={14} title={t("s14")}>
            <LegalBody>
              <p>{rich("s14.email")}</p>
              <p>{rich("s14.platform")}</p>
              <p>{rich("s14.github")}</p>
              <p>{t("body.s14.operator")}</p>
            </LegalBody>
          </LegalSection>

          <LegalSeeAlso
            links={[
              { href: `/${locale}/disclaimer`, label: t("seeDisclaimer") },
              { href: `/${locale}/about`, label: t("seeAbout") },
            ]}
          />
        </LegalLayout>
      </ModulePage>
    </main>
  );
}
