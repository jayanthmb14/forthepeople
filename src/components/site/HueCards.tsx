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
  /** One word at the top right ("Monthly"). */
  tag?: React.ReactNode;
  /** A button at the foot of the card. */
  foot?: React.ReactNode;
}

/** @prop heading  Level of the card names: h2 straight under the page title, else h3. */
export default function HueCards({ cards, label, heading: Heading = "h3" }: { cards: HueCard[]; label?: string; heading?: "h2" | "h3" }) {
  return (
    <ul className={styles.cards} aria-label={label}>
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
            <div className={styles.top}>
              {c.media}
              {c.tag && <span className={styles.tag}>{c.tag}</span>}
            </div>
            <Heading className={`ftp-title ${styles.title}`}>
              {!c.href ? (
                c.title
              ) : outside ? (
                <a href={c.href} target="_blank" rel="noopener noreferrer" className={styles.link}>{name}</a>
              ) : (
                <Link href={c.href} className={styles.link}>{name}</Link>
              )}
            </Heading>
            {c.text && <p className={styles.text}>{c.text}</p>}
            {c.foot && <div className={styles.foot}>{c.foot}</div>}
          </li>
        );
      })}
    </ul>
  );
}
