/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// /[locale]/feedback — translated metadata here (the page itself is a
// client component and cannot export any).
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { sharePreview } from "@/lib/share-preview";

export { default } from "./FeedbackClient";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "page_feedback" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...sharePreview({ locale, path: "/feedback", title, description }) };
}
