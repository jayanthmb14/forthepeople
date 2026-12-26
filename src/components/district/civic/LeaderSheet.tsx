/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// LeaderSheet — everything about one person: the job in plain words, level,
// party, since when, office phone and email when stored, how the record was
// checked, and the latest stories that name them (/api/data/leader-news:
// up to 5, last 6 months). Contact rows appear only when stored; the news
// list says plainly when nothing names the person.
"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ExternalLink, Mail, Phone } from "lucide-react";
import type { Leader } from "@/hooks/useRealtimeData";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { LoadingShell, PrimaryButton, ToolbarButton } from "@/components/district/ui";
import NewsList from "@/components/news/NewsList";
import { useFormat } from "@/i18n/client";
import { scriptLang } from "@/lib/utils/script-lang";
import type { LeaderNewsPayload } from "@/app/api/data/leader-news/route";
import { PartyName } from "./LeaderDirectory";
import { townName } from "@/i18n/town-name";
import { LeaderPhoto, RoleName, leaderProvenance, roleDescription, roleParts, seatPlace, seatKeptFor, tierMeta } from "./leader-shared";
import { ladderTier } from "@/lib/civic/leader-level";
import { isMpRole } from "@/lib/leader-roles";
import { apiQuery, apiUrl } from "@/lib/api-client";

/** Affidavits of every candidate who stood for election (ECI). */
const AFFIDAVIT_URL = "https://affidavit.eci.gov.in/";
/** Attendance, questions, debates and bills of every MP (PRS Legislative Research). */
const MP_TRACK_URL = "https://prsindia.org/mptrack";

export function LeaderSheet({
  leader,
  onClose,
  district,
  state,
}: {
  leader: Leader | null;
  onClose: () => void;
  district: string;
  state: string;
}) {
  const t = useTranslations("page_leadership");
  const f = useFormat();
  const open = leader !== null;
  const id = leader?.id ?? "";
  const { data, isLoading, isError } = useQuery<{ data: LeaderNewsPayload | null }>({
    ...apiQuery<{ data: LeaderNewsPayload | null }>(
      apiUrl("/api/data/leader-news", { district, state, id, locale: f.locale }),
    ),
    enabled: open && id.length > 0,
  });

  if (!leader) return null;
  const l = leader;
  const extra = data?.data ?? null;
  const fmtDate = (iso: string) => f.date(iso, { day: "numeric", month: "short", year: "numeric" });
  const meta = tierMeta(ladderTier(l), t);
  const role = roleParts(l, t, f.locale, district, extra?.roleLocal);
  const nameLocal = l.nameLocal ?? extra?.nameLocal ?? null;
  const phone = l.phone ?? extra?.contact.phone ?? null;
  const email = l.email ?? extra?.contact.email ?? null;
  const party = l.party?.trim() || null;
  const seat = seatPlace(l.constituency);
  const tel = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : null;
  const news = extra?.news ?? [];
  const newsFailed = isError || (data !== undefined && !data.data);
  const quiet = { color: "var(--ftp-text-2)" };

  return (
    <DetailSheet
      open={open}
      onClose={onClose}
      title={l.name}
      subtitle={<RoleName parts={role} />}
      media={l.photoUrl ? <LeaderPhoto photoUrl={l.photoUrl} /> : undefined}
      footer={
        tel || email || l.tier === 4 || isMpRole(l.role) ? (
          <>
            {tel && <PrimaryButton icon={Phone} href={tel}>{t("sheet.call")}</PrimaryButton>}
            {email && <ToolbarButton icon={Mail} href={`mailto:${email}`}>{t("sheet.email")}</ToolbarButton>}
            {l.tier === 4 && <ToolbarButton icon={ExternalLink} href={AFFIDAVIT_URL} external>{t("sheet.affidavit")}</ToolbarButton>}
            {isMpRole(l.role) && <ToolbarButton icon={ExternalLink} href={MP_TRACK_URL} external>{t("sheet.parliament")}</ToolbarButton>}
          </>
        ) : undefined
      }
    >
      <p className="ftp-body">{roleDescription(l, t)}</p>

      <DetailList
        rows={[
          { label: t("sheet.level"), value: meta.label },
          { label: t("sheet.localName"), value: nameLocal && nameLocal !== l.name ? nameLocal : null, lang: nameLocal ? scriptLang(nameLocal) : undefined },
          // Officers (level 3) belong to no party; say so instead of leaving a gap.
          { label: t("sheet.party"), value: party ? <PartyName party={party} /> : l.tier === 3 ? t("sheet.noParty") : null },
          { label: t("sheet.constituency"), value: seat && townName(seat, state, district, "en") !== seat ? t("sheet.seatNamed", { place: townName(seat, state, district, f.locale), seat }) : seat && townName(seat, state, district, f.locale) },
          { label: t("sheet.since"), value: l.since?.trim() || null },
          { label: t("sheet.phone"), value: phone },
          { label: t("sheet.emailLabel"), value: email },
          { label: t("sheet.checked"), value: leaderProvenance(l, t, fmtDate) },
        ]}
      />
      {!phone && !email && !isLoading && <p className="ftp-body" style={quiet}>{t("sheet.noContact")}</p>}
      {party && <p className="ftp-body" style={quiet}>{t("attribution")}</p>}
      {seatKeptFor(l.constituency) && <p className="ftp-body" style={quiet}>{t(`sheet.kept.${seatKeptFor(l.constituency)}`)}</p>}
      {l.tier === 4 && <p className="ftp-body" style={quiet}>{t("sheet.affidavitHint")}</p>}

      <section>
        <h3 className="ftp-title">{t("sheet.newsTitle")}</h3>
        <p className="ftp-body" style={{ ...quiet, margin: "2px 0 8px" }}>
          {!isLoading && news.length === 0
            ? newsFailed ? t("sheet.newsError") : t("sheet.newsEmpty", { name: l.name })
            : t("sheet.newsLead", { name: l.name })}
        </p>
        {isLoading && <LoadingShell rows={2} />}
        {news.length > 0 && (
          <NewsList
            newTabLabel={t("sheet.newTab")}
            items={news.map((n) => ({
              id: n.id,
              headline: n.title,
              lang: n.lang,
              href: n.url,
              meta: [n.publisher?.trim() || n.source, <time key="when" dateTime={n.publishedAt}>{fmtDate(n.publishedAt)}</time>],
            }))}
          />
        )}
      </section>
    </DetailSheet>
  );
}
