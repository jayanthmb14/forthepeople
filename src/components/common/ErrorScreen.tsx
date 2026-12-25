/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The one screen for "page not found", "something went wrong" and "you are
// offline": a white card with an icon, a title and a sentence, then at most
// two ways on. Colours carry a
// fallback for the case that the stylesheet did not load.
import Link from "next/link";
import { RefreshCw, TriangleAlert, type LucideIcon } from "lucide-react";

const button: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  minHeight: 44,
  padding: "0 20px",
  borderRadius: 12,
  fontSize: 16,
  fontWeight: 600,
  fontFamily: "inherit",
  textDecoration: "none",
  cursor: "pointer",
  background: "var(--ftp-surface, #fff)",
  color: "var(--ftp-text, #15171C)",
  border: "1px solid var(--ftp-border-strong, #C9C6BC)",
};
const primary: React.CSSProperties = { ...button, background: "var(--ftp-brand, #2563EB)", borderColor: "var(--ftp-brand, #2563EB)", color: "#fff" };

export default function ErrorScreen({
  icon: Icon = TriangleAlert,
  title,
  body,
  note,
  retry,
  links = [],
  alert = false,
  children,
}: {
  /** What happened, as a picture (default: a warning sign). */
  icon?: LucideIcon;
  title: string;
  body: string;
  note?: string;
  retry?: { label: string; onClick: () => void };
  links?: Array<{ href: string; label: string; icon?: LucideIcon }>;
  alert?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="ftp-module-page ftp-hue-blue"
      style={{ color: "var(--ftp-text, #15171C)", outline: "none" }}
    >
      <div role={alert ? "alert" : undefined} className={`ftp-card ftp-edge-left ftp-page-card${alert ? " ftp-hue-amber" : ""}`}>
        <span className="ftp-icon-chip ftp-page-chip" aria-hidden>
          <Icon size={24} />
        </span>
        <h1 className="ftp-page-title">{title}</h1>
        <p className="ftp-page-desc">{body}</p>
        {note && <p style={{ gridColumn: "2", margin: "8px 0 0", fontSize: 14, lineHeight: "20px", color: "var(--ftp-text-2, #5D6270)" }}>{note}</p>}
      </div>
      {(retry || links.length > 0) && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
          {retry && (
            <button type="button" onClick={retry.onClick} style={primary}>
              <RefreshCw size={18} aria-hidden />
              {retry.label}
            </button>
          )}
          {links.map((l, i) => (
            <Link key={l.href} href={l.href} style={!retry && i === 0 ? primary : button}>
              {l.icon && <l.icon size={18} aria-hidden />}
              {l.label}
            </Link>
          ))}
        </div>
      )}
      {children}
    </main>
  );
}
