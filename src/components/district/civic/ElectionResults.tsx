/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Past results on the Elections page. Shown only when /api/data/elections
// returns results. Today the API WITHHOLDS them (resultsWithheld: true) until
// every row is re-checked against results.eci.gov.in, so this renders
// nothing; it is kept ready for when the owner switches results back on.
//
// Two sentences (turnout, seats by party), then one row per constituency;
// a tap opens the votes. Results have no "fetched at" time, so every line
// names its election year. Party colour is only ever a small dot.
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ElectionResult } from "@/hooks/useRealtimeData";
import { Chips, Section, useShowAll } from "@/components/district/ui";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { PartyName } from "@/components/district/civic/LeaderDirectory";
import { Row, Rows } from "@/components/services-2/rows";
import { seatsByParty, typeKey } from "@/lib/civic/election-results";
import { useFormat } from "@/i18n/client";

export function ElectionResults({ results }: { results: ElectionResult[] }) {
  const t = useTranslations("page_elections");
  const f = useFormat();
  const [typeFilter, setTypeFilter] = useState("all");
  const [open, setOpen] = useState<ElectionResult | null>(null);
  const filtered = typeFilter === "all" ? results : results.filter((r) => typeKey(r.electionType) === typeFilter);
  const list = useShowAll(filtered);
  if (results.length === 0) return null;

  const typeLabel = (raw: string) => (t.has(`types.${typeKey(raw)}`) ? t(`types.${typeKey(raw)}`) : raw);
  const pctText = (v: number) => f.number(v / 100, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const votes = (party: string | null | undefined, name: string | null | undefined, n: number | null | undefined) =>
    name ? [name, party, n ? t("votes", { n: f.number(n) }) : null].filter(Boolean).join(" · ") : null;
  const b = (c: React.ReactNode) => <strong>{c}</strong>;

  const typeKeys = Array.from(new Set(results.map((r) => typeKey(r.electionType))));
  const recentYear = Math.max(...results.map((r) => r.year));
  const latest = results.filter((r) => r.year === recentYear && r.turnoutPct);
  const avgTurnout = latest.length > 0 ? latest.reduce((s, r) => s + (r.turnoutPct ?? 0), 0) / latest.length : 0;
  const seats = seatsByParty(results);
  const margin = open ? open.margin ?? (open.runnerUpVotes ? open.winnerVotes - open.runnerUpVotes : 0) : 0;

  return (
    <Section title={t("results")}>
      {(latest.length > 0 || seats) && (
        <p className="ftp-body ftp-prose" style={{ marginBottom: 12 }}>
          {latest.length > 0 && <>{t.rich("simple", { year: String(recentYear), pct: Math.round(avgTurnout), count: latest.length, b })} </>}
          {seats && t("seatsLine", { type: typeLabel(seats.type), year: String(seats.year), list: seats.parties.map((p) => `${p.party} ${f.number(p.n)}`).join(", ") })}
        </p>
      )}
      {typeKeys.length > 1 && (
        <div style={{ marginBottom: 12 }}>
          <Chips
            label={t("chipsLabel")}
            value={typeFilter}
            onChange={setTypeFilter}
            items={["all", ...typeKeys].map((k) => ({
              value: k,
              label: k === "all" ? t("all") : typeLabel(results.find((r) => typeKey(r.electionType) === k)?.electionType ?? k),
              count: k === "all" ? results.length : results.filter((r) => typeKey(r.electionType) === k).length,
            }))}
          />
        </div>
      )}
      <Rows label={t("results")}>
        {list.rows.map((r) => (
          <Row
            key={r.id}
            title={r.constituency}
            sub={`${r.winnerName} · ${typeLabel(r.electionType)}, ${r.year}`}
            aside={<PartyName party={r.winnerParty} />}
            onOpen={() => setOpen(r)}
          />
        ))}
      </Rows>
      {list.button}
      <DetailSheet open={!!open} onClose={() => setOpen(null)} title={open?.constituency ?? ""} subtitle={open ? `${typeLabel(open.electionType)}, ${open.year}` : undefined}>
        {open && (
          <DetailList
            rows={[
              { label: t("winner"), value: votes(open.winnerParty, open.winnerName, open.winnerVotes) },
              { label: t("runnerUp"), value: votes(open.runnerUpParty, open.runnerUpName, open.runnerUpVotes) },
              { label: t("margin"), value: margin > 0 ? t("votes", { n: f.number(margin) }) : null },
              { label: t("turnout"), value: open.turnoutPct ? pctText(open.turnoutPct) : null },
              { label: t("next.sources"), value: open.source },
            ]}
          />
        )}
      </DetailSheet>
    </Section>
  );
}
