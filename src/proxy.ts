/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { PLANNED_LOCALES } from "./i18n/languages";

const intlMiddleware = createMiddleware(routing);

// Languages that exist in the registry but are not switched on yet
// (status "planned" in src/i18n/languages.ts) redirect to English.
const UNSHIPPED_LOCALES = PLANNED_LOCALES;

export default function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // /<planned locale> and /<planned locale>/* → /en (see UNSHIPPED_LOCALES
  // above; hi and kn are routed beta locales, not in this list). Before
  // this, such a path fell into the [locale] segment and rendered the
  // English homepage with a 200 — a soft 404 that the audit flagged.
  for (const locale of UNSHIPPED_LOCALES) {
    if (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)) {
      const url = req.nextUrl.clone();
      url.pathname = `/${routing.defaultLocale}`;
      return NextResponse.redirect(url, 307);
    }
  }

  return intlMiddleware(req);
}

export const config = {
  // Match all pathnames except for internal Next.js/API routes
  // Every page path (locale-prefixed or not); files, _next and API are
  // excluded. Locale codes are NOT listed here, so adding a language to
  // the registry needs no change in this file.
  matcher: [
    "/",
    "/((?!_next|_vercel|api|.*\\..*).*)",
  ],
};
