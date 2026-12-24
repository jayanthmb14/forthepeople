/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The one Share button of the site: it opens the phone's share sheet, or
// copies the page's address where there is none and says so.
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Share2 } from "lucide-react";
import { ToolbarButton } from "@/components/district/ui";
import { shareLink } from "@/lib/share-link";

/** @prop text  One sentence sent along with the title and the address. */
export default function ShareButton({ text }: { text?: string }) {
  const t = useTranslations("page_pagekit");
  const [copied, setCopied] = useState(false);

  async function share() {
    if ((await shareLink({ title: document.title, text, url: window.location.href })) !== "copied") return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 3000);
  }

  return (
    <>
      <ToolbarButton icon={copied ? Check : Share2} onClick={share} ariaLabel={copied ? undefined : t("shareAria")}>
        {copied ? t("copied") : t("share")}
      </ToolbarButton>
      <span role="status" className="sr-only">{copied ? t("copied") : ""}</span>
    </>
  );
}
