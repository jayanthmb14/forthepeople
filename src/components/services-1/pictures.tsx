/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Pictures of the daily-life pages: tap water, housing, hospitals, schools
// (design v7 "Hybrid", docs/DESIGN-SYSTEM.md).
//    Pair       a drawing with its figures at its side, under it on a phone
//    PerTeacher one teacher beside as many students as there are for each teacher
//    Stairs     numbered steps that rise, each with its picture
// All text comes translated from the page; the drawings are hidden from
// screen readers because the words beside them say the same.

import type React from "react";
import type { LucideIcon } from "lucide-react";
import { UserRound } from "lucide-react";
import { IconChip } from "@/components/district/ui";
import s from "./pictures.module.css";

/** A drawing and its figures. The figures go under the drawing when both do not fit. */
export function Pair({ picture, children }: { picture: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={s.pair}>
      <div>{picture}</div>
      <div>{children}</div>
    </div>
  );
}

/** One teacher beside `students` students: a ratio, not the size of a class. `children` is the sentence. */
export function PerTeacher({ students, children }: { students: number; children: React.ReactNode }) {
  return (
    <figure className={s.class}>
      <IconChip icon={UserRound} size={56} />
      <div>
        <div aria-hidden className={s.kids}>
          {Array.from({ length: Math.min(80, Math.max(0, Math.round(students))) }, (_, i) => <UserRound key={i} size={20} />)}
        </div>
        <figcaption className="ftp-body">{children}</figcaption>
      </div>
    </figure>
  );
}

/** Steps from the nearest and smallest to the biggest: stairs on a wide page, a list on a phone. */
export function Stairs({ steps }: { steps: { icon: LucideIcon; title: string; body: string }[] }) {
  return (
    <ol className={`ftp-card ${s.stairs}`}>
      {steps.map((x, i) => (
        <li key={x.title}>
          <span aria-hidden className={s.step} style={{ "--rise": i } as React.CSSProperties}>
            <x.icon size={24} />
          </span>
          <span className={s.words}>
            <span className="ftp-title">{i + 1}. {x.title}</span>
            <span className={s.body}>{x.body}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
