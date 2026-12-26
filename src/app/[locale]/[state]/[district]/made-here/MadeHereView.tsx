/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Made here: a card with a picture for each product, the marks that say which
// government list it is on, what each mark means, and three steps for people
// who make such a thing. Words: page_made-here; common ones in page_facts.
"use client";

import type React from "react";
import { useTranslations } from "next-intl";
import { BadgeCheck, ExternalLink, Megaphone, ShoppingBasket, Store, Tags, Utensils, type LucideIcon } from "lucide-react";
import { ModulePage, PageHeader, PictureCard, SimpleWords } from "@/components/district/ui";
import { HowItWorks } from "@/components/district/visuals";
import { AskWhy, FactNotes, FactPair, FactStack, NextStep, useAreaName } from "@/components/facts/parts";
import { PageActions } from "@/components/district/page-kit";
import { useFormat } from "@/i18n/client";
import type { FactSource } from "@/lib/facts";
import ProductPicture from "./ProductPicture";
import { MARKS, type Mark, type ProductGroup } from "./products";
import s from "./made-here.module.css";

const MARK_ICON: Record<Mark, LucideIcon> = { odop: Megaphone, food: Utensils, gi: BadgeCheck };

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className={s.link} href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <ExternalLink size={16} aria-hidden />
    </a>
  );
}

export default function MadeHereView({ locale, state, district, groups, sources, officialPage }: { locale: string; state: string; district: string; groups: ProductGroup[]; sources: Record<Mark, FactSource>; officialPage: string }) {
  const t = useTranslations("page_made-here");
  const f = useFormat();
  const areaName = useAreaName(state, district);
  const name = areaName(null);
  const base = `/${locale}/${state}/${district}`;

  // Both parts of Mumbai have jewellery: the sentence says it once.
  const marksOf = new Map<string, Set<Mark>>();
  for (const p of groups.flatMap((g) => g.products)) marksOf.set(p.key, new Set([...(marksOf.get(p.key) ?? []), ...p.marks]));
  const keys = [...marksOf.keys()];
  const withMark = (m: Mark) => keys.filter((k) => marksOf.get(k)!.has(m));
  const list = (all: string[]) => {
    const names = all.map((k) => t(`name.${k}`));
    return names.length < 2 ? names.join("") : t("and", { list: names.slice(0, -1).join(", "), last: names[names.length - 1] });
  };
  const gi = withMark("gi");
  const answer =
    keys.length > 4 && gi.length > 0
      ? t("answer.many", { district: name, n: f.number(keys.length), g: gi.length, example: t(`name.${gi.find((k) => marksOf.get(k)!.size === 1) ?? gi[0]}`) })
      : t("answer.few", { district: name, items: list(keys) });

  return (
    <ModulePage>
      <PageHeader title="" description={answer} />

      <FactStack>
        {groups.map((g) => (
          <PictureCard key={g.area ?? "here"} icon={ShoppingBasket} title={t("known", { place: areaName(g.area) })}>
            <ul className={s.grid}>
              {g.products.map((p) => (
                <li key={p.key} className={s.product}>
                  <ProductPicture product={p.key} />
                  <div className={s.words}>
                    <h3 className={s.name}>{t(`name.${p.key}`)}</h3>
                    <p className={s.what}>{t(`what.${p.key}`)}</p>
                    <ul className={s.marks}>
                      {p.marks.map((m) => {
                        const Icon = MARK_ICON[m];
                        return <li key={m}><Icon size={14} aria-hidden />{t(`mark.${m}`)}</li>;
                      })}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>
          </PictureCard>
        ))}

        <FactPair>
          <PictureCard icon={Tags} title={t("marks.title")}>
            <ul className={s.meanings}>
              {MARKS.map((m) => {
                const Icon = MARK_ICON[m];
                return (
                  <li key={m}>
                    <h3 className={s.meaningName}><Icon size={20} aria-hidden />{t(`mark.${m}`)}</h3>
                    <p>{t(`marks.${m}`)}</p>
                    {withMark(m).length === 0 && <p className={s.none}>{t(`none.${m}`, { district: name })}</p>}
                    <Out href={sources[m].url}>{t(`open.${m}`)}</Out>
                  </li>
                );
              })}
            </ul>
          </PictureCard>
          <PictureCard icon={Store} title={t("maker.title")}>
            <div className={s.steps}>
              <HowItWorks
                steps={[
                  { title: t("maker.s1"), body: t("maker.b1") },
                  { title: t("maker.s2"), body: t("maker.b2") },
                  gi.length > 0 ? { title: t("maker.s3"), body: t("maker.b3") } : { title: t("maker.s3new"), body: t("maker.b3new") },
                ]}
              />
            </div>
            <Out href={officialPage}>{t("maker.open")}</Out>
          </PictureCard>
        </FactPair>

        <SimpleWords title={t("why.title")}>{t("why.body")}</SimpleWords>
        <AskWhy base={base} questions={[t("ask.q1", { district: name }), t("ask.q2"), t("ask.q3")]} who={t("ask.who")} />
        <NextStep
          base={base}
          state={state}
          district={district}
          options={[
            { topic: "industries", question: t("next.q"), action: t("next.a") },
            { topic: "find-work", question: t("nextWork.q"), action: t("nextWork.a") },
            { topic: "schemes", question: t("nextHelp.q"), action: t("nextHelp.a") },
          ]}
        />
        <FactNotes
          checked={t("notes.checked")}
          notes={[
            t("notes.choice"),
            t("notes.area"),
            t("notes.pictures"),
            ...(district === "mysuru" ? [t("notes.mysuru")] : []),
            ...(district === "mumbai" ? [t("notes.mumbai")] : []),
          ]}
          sources={MARKS.map((m) => ({ source: sources[m], what: t(`open.${m}`), when: t(`when.${m}`) }))}
        />
        <PageActions locale={locale} district={district} moduleSlug="made-here" compare={false} shareText={answer} />
      </FactStack>
    </ModulePage>
  );
}
