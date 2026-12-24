/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The longer explainer: each part is a closed section. On a Kannada page a
// part uses its Kannada text when we have one; other text is English and
// marked so for screen readers.
"use client";

import { useLocale } from "next-intl";
import Markdown from "./markdown";

export type ExplainerSection = { slug: string; orderIndex: number; title: string; bodyMd: string; bodyKn: string | null };

export default function HowTenderWorks({ sections }: { sections: ExplainerSection[] }) {
  const kannada = useLocale() === "kn";
  return (
    <div>
      {sections.map((s) => (
        <details key={s.slug} className="ftp-fold" style={{ borderTop: "1px solid var(--ftp-border)" }}>
          <summary lang="en">{s.title}</summary>
          <div lang={kannada && s.bodyKn ? "kn" : "en"} style={{ paddingBottom: 16 }}>
            <Markdown text={kannada && s.bodyKn ? s.bodyKn : s.bodyMd} />
          </div>
        </details>
      ))}
    </div>
  );
}
