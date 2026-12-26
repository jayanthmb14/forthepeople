/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// "Skip to main content" for keyboard and screen-reader users, in the page
// language. Every public page has <main id="main-content" tabIndex={-1}>;
// the admin pages only have a plain <main>.
"use client";

import { useTranslations } from "next-intl";

export default function SkipLink() {
  const t = useTranslations("header");
  return (
    <a
      href="#main-content"
      className="skip-nav"
      onClick={(e) => {
        const target = document.getElementById("main-content") ?? document.querySelector("main");
        if (!target) return;
        e.preventDefault();
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        // The whole page is the target: no ring around it.
        target.style.outline = "none";
        target.focus();
        target.scrollIntoView();
      }}
    >
      {t("skip")}
    </a>
  );
}
