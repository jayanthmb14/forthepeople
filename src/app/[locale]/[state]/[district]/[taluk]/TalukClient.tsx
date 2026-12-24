/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ModulePage, PageHeader, Section } from "@/components/district/ui";
import PlaceList, { type ListedPlace } from "@/components/district/overview/PlaceList";
import { useIntro } from "@/components/district/overview/useIntro";
import s from "@/components/district/overview/overview.module.css";
import DisclaimerLine from "@/components/home/DisclaimerLine";
import { usePolice, useTaluks } from "@/hooks/useRealtimeData";
import { useFormat } from "@/i18n/client";

interface Props {
  state: string;
  district: string;
  taluk: string;
  name: string;
  nameLocal?: string;
  /** Taluks of the district, or null when our list is not the official one. */
  count: number | null;
  others: ListedPlace[];
}

export default function TalukClient({ state, district, taluk, name, nameLocal, count, others }: Props) {
  const t = useTranslations("page_taluk");
  const f = useFormat();
  const base = `/${useLocale()}/${state}/${district}`;
  const { name: districtName, units, unit } = useIntro(state, district, count);
  const inline = units.toLocaleLowerCase();
  const talukId = useTaluks(district, state).data?.data.find((x) => x.slug === taluk)?.id;
  const stations = (usePolice(district, state).data?.data.stations ?? []).filter((p) => talukId && p.talukId === talukId);

  return (
    <ModulePage>
      <PageHeader
        title={count ? t("title", { name, unit }) : name}
        titleLocal={nameLocal}
        description={
          count
            ? t("oneOf", { name, district: districtName, n: f.number(count), units: inline })
            : t("notOfficial", { name, district: districtName, units: inline })
        }
      >
        <DisclaimerLine />
      </PageHeader>
      {stations.length > 0 && (
        <Section title={t("police")}>
          <ul className={s.rows}>
            {stations.map((p) => (
              <li key={p.id} className={s.row}>
                <span className={s.value}>{p.name}</span>
                {p.phone && <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="ftp-link">{p.phone}</a>}
              </li>
            ))}
          </ul>
          <p className={s.after}>
            <Link href={`${base}/police`} className="ftp-link">{t("allPolice", { district: districtName })}</Link>
          </p>
        </Section>
      )}
      <Section title={t("whole", { district: districtName })}>
        <p className="ftp-body">{t("wholeNote")}</p>
        <Link href={base} className="ftp-link">{t("open", { district: districtName })}</Link>
      </Section>
      {others.length > 0 && (
        <Section title={t("others", { units: inline, district: districtName })}>
          <PlaceList places={others} base={base} />
        </Section>
      )}
    </ModulePage>
  );
}
