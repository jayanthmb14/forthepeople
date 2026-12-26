/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// PriceChart — the last 3 months of one price as a line, with its high and
// low beside it. Plain SVG drawn on the server; the words are HTML so they
// never stretch, and `label` says the same in a sentence.
import type { PricePoint } from "@/lib/markets/compute";
import styles from "./prices.module.css";

const W = 320;
const H = 88;
const PAD = 4;

export default function PriceChart({
  points,
  label,
  startLabel,
  endLabel,
  highLabel,
  lowLabel,
}: {
  points: PricePoint[];
  /** One sentence for screen readers: from, to, high, low. */
  label: string;
  startLabel: string;
  endLabel: string;
  highLabel: string;
  lowLabel: string;
}) {
  // Never draw a chart from one point (docs/DESIGN-SYSTEM.md §4).
  if (points.length < 2) return null;
  const values = points.map((p) => p.v);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => PAD + (i / (points.length - 1)) * (W - PAD * 2);
  const y = (v: number) => PAD + (1 - (v - min) / span) * (H - PAD * 2);
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");

  return (
    <figure className={styles.chart}>
      <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        <path d={line} fill="none" stroke="var(--ftp-brand)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div aria-hidden className={`ftp-num ${styles.highLow}`}>
        <span>{highLabel}</span>
        <span>{lowLabel}</span>
      </div>
      <figcaption aria-hidden className={styles.ends}>
        <span>{startLabel}</span>
        <span>{endLabel}</span>
      </figcaption>
    </figure>
  );
}
