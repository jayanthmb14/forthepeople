/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// HueCards — a few things to choose from, each a white card with its own
// colour on top: picture, name, a sentence and, if needed, a button. With
// `href` the whole card is the link. For longer lists use PlainList.
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { hueClass, type Hue } from "@/lib/design/hues";
import styles from "./hue-cards.module.css";

export interface HueCard {
  key: string;
  hue: Hue;
  /** The picture: a HueIcon or a small drawing. */
  media: React.ReactNode;
  title: React.ReactNode;
  /** An address starting with http opens in a new tab. */
  href?: string;
  text?: React.ReactNode;
  /** The price, large in the colour of the card: "₹99", "a month", "Cancel any time." */
  price?: { value: string; unit: string; note: string };
  /** A button at the foot of the card. */
  foot?: React.ReactNode;
}

/**
 * @prop heading  Level of the card names: h2 straight under the page title, else h3.
 * @prop fit      "row": all in one row on a computer, to compare them (up to five);
 *                "pair": two cards that fill the width.
 */
export default function HueCards({ cards, label, heading: Heading = "h3", fit }: { cards: HueCard[]; label?: string; heading?: "h2" | "h3"; fit?: "row" | "pair" }) {
  return (
    <ul className={styles.cards} data-fit={fit} aria-label={label}>
      {cards.map((c) => {
        const outside = !!c.href && /^https?:/.test(c.href);
        const Arrow = outside ? ExternalLink : ArrowRight;
        const name = (
          <>
            {c.title}
            <Arrow size={16} aria-hidden />
          </>
        );
        return (
          <li key={c.key} className={`ftp-card ftp-edge-top ${hueClass(c.hue)} ${styles.card}`}>
            <div className={styles.top}>{c.media}</div>
            <Heading className={`ftp-title ${styles.title}`}>
              {!c.href ? (
                c.title
              ) : outside ? (
                <a href={c.href} target="_blank" rel="noopener noreferrer" className={styles.link}>{name}</a>
              ) : (
                <Link href={c.href} className={styles.link}>{name}</Link>
              )}
            </Heading>
            {c.price && (
              <p className={styles.price}>
                <strong className="ftp-stat-value">{c.price.value}</strong> {c.price.unit}
                <span>{c.price.note}</span>
              </p>
            )}
            {c.text && <p className={styles.text}>{c.text}</p>}
            {c.foot && <div className={styles.foot}>{c.foot}</div>}
          </li>
        );
      })}
    </ul>
  );
}
