/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The little markdown the tender texts in the database use: paragraphs,
// lists, pipe tables, **bold**, *italic* and `code`. No library for that.

import type { ReactNode } from "react";

const LIST: React.CSSProperties = { margin: "8px 0", paddingInlineStart: 24, display: "grid", gap: 4 };

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, i) =>
    part.startsWith("**") && part.length > 4 ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : /^\*[^*]+\*$/.test(part) ? (
      <em key={i}>{part.slice(1, -1)}</em>
    ) : /^`[^`]+`$/.test(part) ? (
      <span key={i} className="ftp-num">{part.slice(1, -1)}</span>
    ) : (
      part
    ),
  );
}

const cells = (row: string) => row.split("|").map((c) => c.trim()).filter(Boolean);

export default function Markdown({ text }: { text: string }) {
  return (
    <div className="ftp-body" style={{ maxWidth: "72ch" }}>
      {text.split(/\n\n+/).map((block, i) => {
        const lines = block.split("\n").map((l) => l.trim());
        if (lines.length > 2 && lines[0].startsWith("|") && /\|\s*-+/.test(lines[1])) {
          return (
            <div key={i} style={{ overflowX: "auto", margin: "12px 0" }}>
              <table style={{ borderCollapse: "collapse", textAlign: "start" }}>
                <thead>
                  <tr>{cells(lines[0]).map((c, j) => <th key={j} scope="col" style={{ ...CELL, fontWeight: 600 }}>{inline(c)}</th>)}</tr>
                </thead>
                <tbody>
                  {lines.slice(2).filter((l) => l.startsWith("|")).map((l, r) => (
                    <tr key={r}>{cells(l).map((c, j) => <td key={j} style={CELL}>{inline(c)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (lines.every((l) => /^\d+\.\s/.test(l))) {
          return <ol key={i} style={{ ...LIST, listStyle: "decimal" }}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\d+\.\s*/, ""))}</li>)}</ol>;
        }
        if (lines.every((l) => /^[-*]\s/.test(l))) {
          return <ul key={i} style={{ ...LIST, listStyle: "disc" }}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^[-*]\s*/, ""))}</li>)}</ul>;
        }
        return <p key={i} style={{ margin: "8px 0" }}>{inline(block)}</p>;
      })}
    </div>
  );
}

const CELL: React.CSSProperties = { padding: "8px 16px 8px 0", borderBottom: "1px solid var(--ftp-border)", textAlign: "start", verticalAlign: "top" };
