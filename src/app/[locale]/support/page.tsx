/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// /support — "How can I help keep this free, and what does my money do?"
// The five plans as one list with a button each, how to subscribe, the
// supporters, and (closed) where the money goes and why the site exists.
//
// The money flow lives in <SupportCheckout />: the English tier `label` is
// also Razorpay's description, and `?tier=&state=&district=` opens that form.
// Admin-written text is shown only while it is true (bio-check.ts).
import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SupportCheckout from "@/components/support/SupportCheckout";
import OurSupporters from "@/components/support/OurSupporters";
import { bioIssues, shownCosts } from "@/components/support/bio-check";
import { ModulePage, Section } from "@/components/district/ui";
import { HowItWorks } from "@/components/district/visuals";
import PlainList from "@/components/site/PlainList";
import SiteHeader from "@/components/site/SiteHeader";
import siteStyles from "@/components/site/site.module.css";
import { TIER_CONFIG, TIER_ORDER } from "@/lib/constants/razorpay-plans";
import { getPlatformFacts } from "@/lib/platform-facts";
import { prisma } from "@/lib/db";
import { SUPPORT_DEFAULTS, type CostBreakdownItem, type HelpItem, type SupportPageContent } from "@/lib/support-defaults";
import { NUMBER_LOCALE } from "@/i18n/languages";
import { sharePreview } from "@/lib/share-preview";

export const revalidate = 86400; // content rarely changes; daily is enough

/** Markdown-lite: **bold** and blank lines between paragraphs. */
function renderBioText(text: string): React.ReactNode {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return paragraphs.map((para, i) => (
    <p key={i}>
      {para.split(/(\*\*[^*]+\*\*)/g).map((seg, j) =>
        seg.startsWith("**") && seg.endsWith("**") ? <strong key={j}>{seg.slice(2, -2)}</strong> : seg,
      )}
    </p>
  ));
}

async function loadSupportContent(): Promise<SupportPageContent> {
  try {
    const row = await prisma.supportPageConfig.findUnique({ where: { id: "support-page-config" } });
    if (!row) return SUPPORT_DEFAULTS;
    const cost = Array.isArray(row.costBreakdown) ? (row.costBreakdown as unknown as CostBreakdownItem[]) : SUPPORT_DEFAULTS.costBreakdown;
    const help = Array.isArray(row.helpItems) ? (row.helpItems as unknown as HelpItem[]) : SUPPORT_DEFAULTS.helpItems;
    return {
      bioName: row.bioName || SUPPORT_DEFAULTS.bioName,
      bioSubtitle: row.bioSubtitle || SUPPORT_DEFAULTS.bioSubtitle,
      bioText: row.bioText || SUPPORT_DEFAULTS.bioText,
      photoUrl: row.photoUrl || SUPPORT_DEFAULTS.photoUrl,
      costBreakdown: cost.length ? cost : SUPPORT_DEFAULTS.costBreakdown,
      helpItems: help.length ? help : SUPPORT_DEFAULTS.helpItems,
    };
  } catch (err) {
    console.warn("[support] loadSupportContent fell back to defaults:", err);
    return SUPPORT_DEFAULTS;
  }
}

const FACTS = getPlatformFacts();

type Props = { params: Promise<{ locale?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale ?? "en";
  const t = await getTranslations({ locale, namespace: "page_support" });
  const nf = new Intl.NumberFormat(NUMBER_LOCALE);
  const title = t("metaTitle");
  const description = t("metaDescription", { amount: `₹${nf.format(TIER_CONFIG.district.amount)}` });
  return { title: { absolute: title }, description, ...sharePreview({ locale, path: "/support", title, description }) };
}

export default async function SupportPage({ params }: Props) {
  const locale = (await params).locale ?? "en";
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "page_support" });
  const nf = new Intl.NumberFormat(NUMBER_LOCALE);
  const inr = (n: number) => `₹${nf.format(n)}`;

  const content = await loadSupportContent();
  // The admin-written bio is shown only when it is safe (bio-check.ts).
  const issues = bioIssues(content.bioText, FACTS);
  if (issues.length > 0) {
    console.warn(`[support] founder bio hidden until it is rewritten in the admin panel: ${issues.join("; ")}`);
  }
  const costs = shownCosts(content.costBreakdown);
  const adminLang = locale === "en" ? undefined : "en"; // admin-written text, shown as stored

  const plans = TIER_ORDER.map((key) => {
    const tier = TIER_CONFIG[key];
    return {
      key,
      title: t.has(`tier_${key}_name`) ? t(`tier_${key}_name`) : tier.name,
      text: [t.has(`tier_${key}_desc`) ? t(`tier_${key}_desc`) : tier.description, !tier.isRecurring && t("noteOnce", { min: inr(tier.minAmount) })]
        .filter(Boolean)
        .join(" "),
      aside: (
        <Suspense fallback={<div aria-hidden style={{ minHeight: 44 }} />}>
          <SupportCheckout
            tier={{
              label: tier.name,
              defaultAmount: tier.amount,
              minAmount: tier.minAmount,
              maxAmount: tier.maxAmount,
              step: tier.step,
              accent: tier.accent,
              isMonthly: tier.isRecurring,
              tierKey: key,
              requiresDistrict: tier.requiresDistrict,
              requiresState: tier.requiresState,
            }}
          />
        </Suspense>
      ),
    };
  });

  return (
    <main id="main-content" tabIndex={-1}>
      <ModulePage>
        <SiteHeader title={t("title")} description={t("lead")} />

        <Section id="tiers" title={t("tiersTitle")}>
          <PlainList rows={plans} label={t("tiersTitle")} />
        </Section>

        <Section title={t("howTitle")}>
          <HowItWorks steps={(["how1", "how2", "how3"] as const).map((k) => ({ title: t(`${k}Title`), body: t(`${k}Body`) }))} />
          <p className="ftp-source">
            {t.rich("howNote", { link: (c) => <a href="mailto:support@forthepeople.in">{c}</a> })}
          </p>
        </Section>

        <Section title={t("supportersTitle")}>
          <OurSupporters />
          <p className={siteStyles.links}>
            <Link href={`/${locale}/contributors`} className={siteStyles.link}>
              {t("leaderboardLink")}
            </Link>
          </p>
        </Section>

        {costs.length > 0 && (
          <details className="ftp-fold">
            <summary>{t("moneyTitle")}</summary>
            <div className={`ftp-fold-body ${siteStyles.prose}`}>
              <ul lang={adminLang}>
                {costs.map((c) => (
                  <li key={c.label}>
                    {c.label}: {c.pct}%
                  </li>
                ))}
              </ul>
              <p>{t("moneyNote")}</p>
            </div>
          </details>
        )}
        {issues.length === 0 && (
          <details className="ftp-fold">
            <summary>{t("bioTitle")}</summary>
            <div className={`ftp-fold-body ${siteStyles.prose}`} lang={adminLang}>
              <p>
                <strong>{content.bioName}</strong>, {content.bioSubtitle}
              </p>
              {renderBioText(content.bioText)}
            </div>
          </details>
        )}

        <Section title={t("helpTitle")}>
          <p className={siteStyles.links}>
            <Link href={`/${locale}/contribute`} className={siteStyles.link}>
              {t("contributeLink")}
            </Link>
            <Link href={`/${locale}/feedback?type=wrong_data`} className={siteStyles.link}>
              {t("reportLink")}
            </Link>
          </p>
        </Section>
      </ModulePage>
    </main>
  );
}
