/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import ScopedMessages from "@/i18n/ScopedMessages";
import { setRequestLocale } from "next-intl/server";
import { getLanguage } from "@/i18n/languages";
import { notFound } from "next/navigation";
import { routing, type Locale } from "@/i18n/routing";
import QueryProvider from "@/components/providers/QueryProvider";
import MigrationBanner from "@/components/layout/MigrationBanner";
import PageProgressBar from "@/components/common/PageProgressBar";

// Site-wide chrome: the 56 px header, and at the end of every page the
// "Report a problem" link and the footer. The footer's GitHub star count is
// fetched here on the server (cached for an hour) so no visitor's browser
// ever calls api.github.com.
import HeaderBar from "@/components/home/HeaderBar";
import { getGithubStars } from "@/components/home/github-stars";
import Footer from "@/components/home/Footer";
import SkipLink from "@/components/common/SkipLink";
import ReportButton from "@/components/common/ReportButton";
// The once-in-a-while "Sorry to interrupt" support card (lazy, client only;
// rules in src/components/support/nudge-logic.ts). Prices come from the plan table.
import SupportNudgeMount from "@/components/support/SupportNudgeMount";
import { smallestAmounts } from "@/components/support/nudge-logic";
import { TIER_CONFIG } from "@/lib/constants/razorpay-plans";

const NUDGE_PRICES = smallestAmounts(TIER_CONFIG);

// The site tour: a tiny client mount that loads the tour when the footer
// link asks for it — src/components/tour/TourMount.tsx.
import TourMount from "@/components/tour/TourMount";

/**
 * Only the locales in src/i18n/routing.ts may render this layout.
 *
 * Before this check, ANY first path segment matched `[locale]` — so
 * `/random-xyz.json` or `/hi` quietly rendered the English homepage with a
 * 200 status ("soft 404"). Search engines index those as duplicate pages and
 * uptime monitors can never see a real error. Unknown locales now fall
 * through to the root not-found page with a proper 404.
 */
function isSupportedLocale(value: string): value is Locale {
  return (routing.locales as readonly string[]).includes(value);
}

/**
 * Tell Next.js the complete list of valid `[locale]` values and refuse
 * anything else (`dynamicParams = false`). This returns a 404 for
 * `/random-xyz.json` BEFORE the homepage's database query runs — the
 * `notFound()` guard below is the belt, this is the braces.
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}
export const dynamicParams = false;

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  // Static rendering: tell next-intl the locale instead of reading headers.
  setRequestLocale(locale);

  const githubStars = await getGithubStars();
  const lang = getLanguage(locale);

  return (
    <ScopedMessages scope="root" locale={locale}>
      {/* lang + dir for everything rendered in this language (screen
          readers, hyphenation, the :lang() font rules in globals.css,
          right-to-left scripts). The inline script also updates <html>. */}
      <div lang={locale} dir={lang.dir} className="ftp-locale-root">
        <SkipLink />
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.lang=${JSON.stringify(locale)};document.documentElement.dir=${JSON.stringify(lang.dir)};`,
          }}
        />
        <QueryProvider>
          <PageProgressBar />
          <MigrationBanner />
          <HeaderBar locale={locale} />
          <div className="ftp-page-body">
            {children}
            <ReportButton />
          </div>
          <Footer locale={locale} githubStars={githubStars} />
          <SupportNudgeMount monthlyFrom={NUDGE_PRICES.monthly} onceFrom={NUDGE_PRICES.once} />
          <TourMount />
        </QueryProvider>
      </div>
    </ScopedMessages>
  );
}
