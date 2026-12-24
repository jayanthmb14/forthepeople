/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The one screen for "page not found", "something went wrong" and "you are
// offline": a title, a sentence and at most two ways on. Colours carry a
// fallback because global-error.tsx replaces the page's own stylesheet.
import Link from "next/link";

const button: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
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
  title,
  body,
  note,
  retry,
  links = [],
  alert = false,
  children,
}: {
  title: string;
  body: string;
  note?: string;
  retry?: { label: string; onClick: () => void };
  links?: Array<{ href: string; label: string }>;
  alert?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      style={{ boxSizing: "border-box", maxWidth: 1120, margin: "0 auto", minHeight: "50vh", padding: "24px 16px 48px", color: "var(--ftp-text, #15171C)" }}
    >
      <div role={alert ? "alert" : undefined} style={{ maxWidth: 640 }}>
        <h1 style={{ margin: 0, fontSize: 28, lineHeight: 1.3, fontWeight: 700, textWrap: "balance" }}>{title}</h1>
        <p style={{ margin: "8px 0 0", fontSize: 16, lineHeight: "26px", color: "var(--ftp-text-2, #5D6270)" }}>{body}</p>
        {note && <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: "20px", color: "var(--ftp-text-2, #5D6270)" }}>{note}</p>}
      </div>
      {(retry || links.length > 0) && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 24 }}>
          {retry && (
            <button type="button" onClick={retry.onClick} style={primary}>
              {retry.label}
            </button>
          )}
          {links.map((l, i) => (
            <Link key={l.href} href={l.href} style={!retry && i === 0 ? primary : button}>
              {l.label}
            </Link>
          ))}
        </div>
      )}
      {children}
    </main>
  );
}
