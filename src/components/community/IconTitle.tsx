/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// A section heading with a small icon that says what the list holds. The icon
// stands on white: these pages are grey, and so is the page behind them.
import type { LucideIcon } from "lucide-react";

export default function IconTitle({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <span className="ftp-icon-chip" aria-hidden style={{ background: "var(--ftp-surface)", border: "1px solid var(--ftp-border)" }}>
        <Icon size={18} />
      </span>
      <span>{children}</span>
    </span>
  );
}
