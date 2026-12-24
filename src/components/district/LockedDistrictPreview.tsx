/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The page of a district that is not open yet: what it is, a vote to open
// it, what an open district has (words only, nothing to press), and who
// supports it already.
"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ModulePage, PageHeader, PrimaryButton, Section } from "@/components/district/ui";
import SupporterLines, { type NamedSupporter } from "@/components/district/overview/SupporterLines";
import { useIntro } from "@/components/district/overview/useIntro";
import s from "@/components/district/overview/overview.module.css";
import DisclaimerLine from "@/components/home/DisclaimerLine";
import { useFormat, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { formProblem } from "@/lib/form-problem";
import { getGroupedModules } from "@/lib/constants/sidebar-modules";
import { requestCounts } from "@/lib/overview";
import { stateRequests, supportersUrl } from "@/lib/page-queries";

interface Props {
  state: string;
  district: string;
  nameLocal?: string;
  /** English names, as the votes store them. */
  stateNameEn: string;
  districtNameEn: string;
  population?: number | null;
  area?: number | null;
  unitCount: number | null;
}

export default function LockedDistrictPreview({ state, district, nameLocal, stateNameEn, districtNameEn, population, area, unitCount }: Props) {
  const t = useTranslations("page_locked");
  const f = useFormat();
  const mt = useModuleText();
  const locale = useLocale();
  const intro = useIntro(state, district, unitCount);
  const { data: supporters } = useQuery(apiQuery<{ contributors: NamedSupporter[] }>(supportersUrl(state, district)));

  return (
    <ModulePage>
      <PageHeader title={intro.name} titleLocal={nameLocal} description={`${intro.sentence} ${t("notOpen")}`}>
        <DisclaimerLine />
      </PageHeader>
      {population && area ? (
        <p className={s.note} style={{ marginTop: 12 }}>
          {t("about", { people: f.number(Math.round(population / 1000) * 1000), area: f.number(area) })}
        </p>
      ) : null}
      <Section title={t("voteTitle")}>
        <Vote stateName={stateNameEn} districtName={districtNameEn} label={t("voteFor", { name: intro.name })} />
      </Section>
      <Section title={t("whatYouGet")}>
        <ul className={s.rows}>
          {getGroupedModules().map((g) => (
            <li key={g.key} className={s.row}>
              <span className={s.label}>{mt.group(g.key)}</span>
              <span className="ftp-body">
                {g.modules.filter((m) => m.slug !== "overview" && m.slug !== "contributors").map((m) => mt.label(m.slug)).join(", ")}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <SupporterLines supporters={supporters?.contributors} stateSlug={state} districtSlug={district} allHref={`/${locale}/contributors`} />
    </ModulePage>
  );
}

function Vote({ stateName, districtName, label }: { stateName: string; districtName: string; label: string }) {
  const t = useTranslations("page_locked");
  const f = useFormat();
  const locale = useLocale();
  const { data } = useQuery(apiQuery(stateRequests(stateName)));
  const [step, setStep] = useState<"idle" | "sending" | "thanks" | "voteError" | "limited" | "off">("idle");
  // After a vote: the total the server sent back.
  const [voted, setVoted] = useState<number | null>(null);
  const asked = voted ?? (data ? (requestCounts(data, stateName).get(districtName.toLowerCase()) ?? 0) : null);

  async function vote() {
    setStep("sending");
    try {
      const res = await fetch("/api/district-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stateName, districtName }),
      });
      if (!res.ok) return setStep(({ limit: "limited", off: "off", check: "voteError", failed: "voteError" } as const)[formProblem(res.status)]);
      const json = (await res.json()) as { requestCount?: number };
      if (typeof json.requestCount === "number") setVoted(json.requestCount);
      setStep("thanks");
    } catch {
      setStep("voteError");
    }
  }

  return (
    <>
      <p className="ftp-body">
        {asked !== null && `${t("asked", { n: asked, count: f.number(asked) })} `}
        {t("rule")}
      </p>
      <div className={s.act}>
        {step !== "thanks" && (
          <PrimaryButton onClick={vote} disabled={step === "sending"}>{step === "sending" ? t("sending") : label}</PrimaryButton>
        )}
        <p role="status" className="ftp-body">{step === "idle" || step === "sending" ? "" : t(step)}</p>
        <Link href={`/${locale}/vote-district`} className="ftp-link">{t("seeAll")}</Link>
      </div>
    </>
  );
}
