/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// PriceRow — one price on /prices: its drawing, name, value and date in one line;
// opened, the line of the last 3 months, what it was before, and where it
// comes from. Every string comes ready from price-view.ts. No client code.
import { ArrowDownRight, ArrowUpRight, ChevronDown, Droplet } from "lucide-react";
import { GoldCoin, MoneyNote, RisingChart, SilverBar } from "@/components/home/HomeGlyphs";
import HueIcon from "@/components/site/HueIcon";
import type { Change, PricePoint } from "@/lib/markets/compute";
import type { PriceKey } from "@/lib/markets/prices";
import PriceChart from "./PriceChart";
import styles from "./prices.module.css";

export interface PriceView {
  id: PriceKey;
  name: string;
  about: string;
  /** Present when the source answered. */
  data?: {
    value: string;
    unit: string;
    /** "Up ₹133 (0.9%) since 24 Sep", or null with a single value. */
    sincePrevious: string | null;
    direction: Change["direction"] | null;
    /** "This price is from …" when it is old, else null. */
    stale: string | null;
    chart: { points: PricePoint[]; label: string; startLabel: string; endLabel: string; highLabel: string; lowLabel: string } | null;
    before: Array<{ label: string; value: string; change: string }>;
    source: string;
    asOf: string;
    sourceUrl: string;
    checkLabel: string;
  };
  /** Shown instead of `data` when the source failed. */
  missing?: string;
}

function Picture({ id }: { id: PriceKey }) {
  if (id === "gold24" || id === "gold22") return <GoldCoin size={32} />;
  if (id === "silver") return <SilverBar size={32} />;
  if (id === "usdInr") return <MoneyNote size={32} />;
  if (id === "crude") return <HueIcon icon={Droplet} hue="slate" size={32} />;
  return <RisingChart size={32} />;
}

export default function PriceRow({ view }: { view: PriceView }) {
  const d = view.data;
  if (!d) {
    return (
      <div className={`${styles.row} ${styles.head}`}>
        <Picture id={view.id} />
        <span>
          <span className={styles.name}>{view.name}</span>
          <span className={styles.quiet}>{view.missing}</span>
        </span>
      </div>
    );
  }
  const Arrow = d.direction === "up" ? ArrowUpRight : d.direction === "down" ? ArrowDownRight : null;
  return (
    <details className={styles.row}>
      <summary className={styles.head}>
        <Picture id={view.id} />
        <span>
          <span className={styles.name}>{view.name}</span>
          <span className={styles.quiet}>{d.stale ?? d.asOf}</span>
        </span>
        <span className={styles.figure}>
          <span className="ftp-num">
            <strong className={styles.value}>{d.value}</strong> {d.unit}
          </span>
          {d.sincePrevious && <span className={`ftp-num ${styles.quiet} ${styles.change}`} data-direction={d.direction}>
              {Arrow && <Arrow size={16} aria-hidden />}
              {d.sincePrevious}
            </span>}
        </span>
        <ChevronDown size={18} aria-hidden className={styles.chevron} />
      </summary>
      <div className={styles.more}>
        <p>{view.about}</p>
        {d.chart && <PriceChart {...d.chart} />}
        {d.before.length > 0 && (
          <dl className={styles.before}>
            {d.before.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd className="ftp-num">
                  {r.value}, {r.change}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="ftp-source">
          {d.source}. {d.stale && `${d.asOf}. `}
          <a href={d.sourceUrl} target="_blank" rel="noopener noreferrer">
            {d.checkLabel}
          </a>
        </p>
      </div>
    </details>
  );
}
