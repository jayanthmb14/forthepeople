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
import { PhoneRow, Row, Rows } from "@/components/services-2/rows";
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
  const words = { name, district: districtName, n: f.number(count ?? 0), units: inline };
  const talukId = useTaluks(district, state).data?.data.find((x) => x.slug === taluk)?.id;
  const stations = (usePolice(district, state).data?.data.stations ?? []).filter((p) => talukId && p.talukId === talukId);

  return (
    <ModulePage>
      <PageHeader
        // "Borough 1" already says what it is.
        title={count && !name.startsWith(unit) ? t("title", { name, unit }) : name}
        titleLocal={nameLocal}
        description={
          !count ? t("notOfficial", words) : t.has(`oneOfIn.${district}`) ? t(`oneOfIn.${district}`, words) : t("oneOf", words)
        }
      >
        <DisclaimerLine />
      </PageHeader>
      {stations.length > 0 && (
        <Section title={t("police")}>
          <Rows label={t("police")}>
            {stations.map((p) =>
              p.phone ? <PhoneRow key={p.id} name={p.name} number={p.phone} ariaLabel={`${p.name}: ${p.phone}`} /> : <Row key={p.id} title={p.name} />,
            )}
          </Rows>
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
