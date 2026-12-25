/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { ModulePage, PictureCard, Section } from "@/components/district/ui";
import PlaceHero from "@/components/district/overview/PlaceHero";
import PlaceList, { type ListedPlace } from "@/components/district/overview/PlaceList";
import { useIntro } from "@/components/district/overview/useIntro";
import s from "@/components/district/overview/overview.module.css";
import { PhoneRow, Row, Rows } from "@/components/services-2/rows";
import { TopicChip, TopicIcon } from "@/components/layout/TopicTile";
import { useFreshness } from "@/hooks/useFreshness";
import { usePolice, useTaluks } from "@/hooks/useRealtimeData";
import { useFormat } from "@/i18n/client";
import { getDistrictHue } from "@/lib/design/hues";
import { districtTopics, topicHref } from "@/lib/topics";

/** What the district's page has for every taluk, in this order. */
const FOR_ALL = ["news", "weather", "crops", "leadership", "services", "schemes", "water", "infrastructure"];

interface Props {
  state: string;
  district: string;
  taluk: string;
  name: string;
  nameLocal?: string;
  /** Taluks of the district, or null when our list is not the official one. */
  count: number | null;
  others: ListedPlace[];
  /** The district's landmark, drawn by the server. */
  mark: React.ReactNode;
}

export default function TalukClient({ state, district, taluk, name, nameLocal, count, others, mark }: Props) {
  const t = useTranslations("page_taluk");
  const f = useFormat();
  const base = `/${useLocale()}/${state}/${district}`;
  const { name: districtName, units, unit } = useIntro(state, district, count);
  const inline = units.toLocaleLowerCase();
  const words = { name, district: districtName, n: f.number(count ?? 0), units: inline };
  const talukId = useTaluks(district, state).data?.data.find((x) => x.slug === taluk)?.id;
  const stations = (usePolice(district, state).data?.data.stations ?? []).filter((p) => talukId && p.talukId === talukId);

  const open = new Set(districtTopics(useFreshness(state, district).datasets).groups.flatMap((g) => g.topics.map((x) => x.slug)));

  return (
    <ModulePage>
      <div className={s.stack}>
        <PlaceHero
          hue={getDistrictHue(district)}
          // "Borough 1" already says what it is.
          name={count && !name.startsWith(unit) ? t("title", { name, unit }) : name}
          nameLocal={nameLocal}
          parent={{ label: t("whole", { district: districtName }), href: base }}
          description={!count ? t("notOfficial", words) : t.has(`oneOfIn.${district}`) ? t(`oneOfIn.${district}`, words) : t("oneOf", words)}
          mark={mark}
        />
        {stations.length > 0 && (
          <PictureCard topic="police" title={t("police")}>
            <div className={s.flush}>
              <Rows label={t("police")}>
                {stations.map((p) =>
                  p.phone ? <PhoneRow key={p.id} name={p.name} number={p.phone} ariaLabel={`${p.name}: ${p.phone}`} /> : <Row key={p.id} title={p.name} />,
                )}
              </Rows>
            </div>
            <Link href={`${base}/police`} className="ftp-link">{t("allPolice", { district: districtName })}</Link>
          </PictureCard>
        )}
        <PictureCard topic={getDistrictHue(district)} mark={<TopicIcon slug="map" size="m" />} title={t("whole", { district: districtName })}>
          <p className="ftp-body">{t("wholeNote")}</p>
          <ul className={s.chips}>
            {FOR_ALL.filter((x) => open.has(x)).map((x) => (
              <li key={x}><TopicChip slug={x} href={topicHref(base, x)} /></li>
            ))}
          </ul>
          <Link href={base} className={s.ask}>
            {t("open", { district: districtName })}
            <ArrowRight size={16} aria-hidden />
          </Link>
        </PictureCard>
      </div>
      {others.length > 0 && (
        <Section title={t("others", { units: inline, district: districtName })}>
          <PlaceList places={others} base={base} />
        </Section>
      )}
    </ModulePage>
  );
}
