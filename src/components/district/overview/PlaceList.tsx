/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Taluks, districts or villages as pills with a map pin. A place without a
// page of its own is the same pill without a frame.
import Link from "next/link";
import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import s from "./overview.module.css";

export interface ListedPlace {
  slug?: string;
  name: string;
  lang?: string;
  /** The other name (own script), or a short fact. */
  note?: string;
  noteLang?: string;
}

export default function PlaceList({ places, base }: { places: readonly ListedPlace[]; base: string }) {
  return (
    <ul className={s.places}>
      {places.map((p) => {
        const text = (
          <>
            <MapPin size={16} aria-hidden />
            <span lang={p.lang}>{p.name}</span>
            {p.note && <small lang={p.noteLang}>{p.note}</small>}
          </>
        );
        return (
          <li key={p.slug ?? p.name}>
            {p.slug ? <Link href={`${base}/${p.slug}`} className={s.place}>{text}</Link> : <span className={s.place}>{text}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** What the listed areas are, where that needs a word (Mumbai's talukas, Kolkata's boroughs). */
export function SubUnitNote({ district }: { district: string }) {
  const t = useTranslations("subUnitNote");
  return t.has(district) ? <p className="ftp-body ftp-prose" style={{ marginBottom: 12 }}>{t(district)}</p> : null;
}
