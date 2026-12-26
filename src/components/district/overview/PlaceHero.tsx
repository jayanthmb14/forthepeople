/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The first card of a place's page (state, district, taluk): where it is,
// its name in two scripts, what it is known for, and on the right the
// drawing of its landmark. The colour is the place's own.
import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDown, MapPin, Sparkles } from "lucide-react";
import DisclaimerLine from "@/components/home/DisclaimerLine";
import { hueClass } from "@/lib/design/hues";
import { scriptLang } from "@/lib/utils/script-lang";
import s from "./overview.module.css";

interface Props {
  /** A hue name (getDistrictHue). */
  hue: string;
  name: string;
  nameLocal?: string;
  /** The place it lies in, and its page. */
  parent: { label: string; href: string };
  /** "7 taluks": plain words, or a chip where it leads somewhere (a list on the page). */
  facts?: (string | { label: string; href: string } | null | undefined | false)[];
  tagline?: string;
  description?: ReactNode;
  /** More lines under the description. */
  children?: ReactNode;
  /** <DistrictLandmark size={104} />, drawn by the server page. */
  mark?: ReactNode;
  actions?: ReactNode;
}

export default function PlaceHero({ hue, name, nameLocal, parent, facts = [], tagline, description, mark, actions, children }: Props) {
  return (
    <header className={`ftp-card ftp-edge-left ${hueClass(hue)} ${s.hero}`}>
      <div className={s.heroText}>
        <p className={s.heroChips}>
          <Link href={parent.href} className={s.heroParent}>
            <span className={s.chip}>
              <MapPin size={14} aria-hidden />
              {parent.label}
            </span>
          </Link>
          {facts.map((x) =>
            !x ? null : typeof x === "string" ? (
              <span key={x} className={s.heroFact}>{x}</span>
            ) : (
              <a key={x.label} href={x.href} className={s.heroParent}>
                <span className={s.chip}>
                  {x.label}
                  <ChevronDown size={14} aria-hidden />
                </span>
              </a>
            ),
          )}
        </p>
        <h1 className={s.heroName}>
          {name}
          {nameLocal && nameLocal !== name && (
            <>
              {" "}
              <span lang={scriptLang(nameLocal)}>{nameLocal}</span>
            </>
          )}
        </h1>
        {tagline && (
          <p className={s.tagline}>
            <Sparkles size={14} aria-hidden />
            {tagline}
          </p>
        )}
        {description && <p className={s.heroLine}>{description}</p>}
        {children}
        <div className={s.heroActions}>
          {actions}
          <DisclaimerLine />
        </div>
      </div>
      {mark && <div className={s.mark} aria-hidden>{mark}</div>}
    </header>
  );
}
