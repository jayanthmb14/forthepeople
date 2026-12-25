"use client";

// Client-side eligibility matcher. CRITICAL: does NOT submit to server.
// Runs pure comparisons against the tender's published eligibility JSON.
// Advocates Act §33 constraint: this is information, not legal advice.
//
// Each result line is a
// message key plus values so it reads right in every language
// (page_tenders.wizard). Registration values stay in English because they
// are matched against the English words the tender publishes; only their
// labels are translated.

import type React from "react";
import { useMemo, useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/district/ui";
import { useMoney } from "@/components/money/useMoney";

type Eligibility = {
  minAnnualTurnoverInr?: number | null;
  yearsRequired?: number | null;
  similarWorkExp?: string | null;
  registrationTypes?: string[];
  locationRestrictions?: string | null;
  mseEligible?: boolean;
  startupEligible?: boolean;
};

type UserProfile = {
  turnoverBand: 0 | 50_00_000 | 1_00_00_000 | 5_00_00_000 | 10_00_00_000 | 50_00_00_000;
  yearsInBusiness: number;
  registrationTypes: string[];
  isMse: boolean;
  isStartup: boolean;
  hasDsc: boolean;
};

/** Turnover bands; the label key is page_tenders.wizard.turnover.<key>. */
const TURNOVER_OPTIONS: { key: string; value: UserProfile["turnoverBand"] }[] = [
  { key: "under50L", value: 0 },
  { key: "50Lto1Cr", value: 50_00_000 },
  { key: "1to5Cr", value: 1_00_00_000 },
  { key: "5to10Cr", value: 5_00_00_000 },
  { key: "10to50Cr", value: 10_00_00_000 },
  { key: "above50Cr", value: 50_00_00_000 },
];

/** Registration types: English value (matched against the tender) + label key. */
const REG_OPTIONS: { value: string; key: string }[] = [
  { value: "Sole proprietor", key: "sole" },
  { value: "Partnership", key: "partnership" },
  { value: "LLP", key: "llp" },
  { value: "Private Limited", key: "pvtltd" },
  { value: "Class I Contractor", key: "class1" },
  { value: "Class II Contractor", key: "class2" },
  { value: "Class III Contractor", key: "class3" },
  { value: "Railways-approved contractor", key: "railways" },
  { value: "MoD-registered vendor", key: "mod" },
];

/** One result line: a message key under page_tenders.wizard.line and its values. */
type Line = { key: string; values?: Record<string, string | number> };

export default function EligibilityWizard({ eligibility, tenderMseReserved, tenderStartupExempt }: { eligibility: Eligibility | null; tenderMseReserved: boolean; tenderStartupExempt: boolean }) {
  const t = useTranslations("page_tenders");
  const m = useMoney();
  const [profile, setProfile] = useState<UserProfile>({
    turnoverBand: 0,
    yearsInBusiness: 0,
    registrationTypes: [],
    isMse: false,
    isStartup: false,
    hasDsc: false,
  });

  const matches = useMemo(() => {
    if (!eligibility) return { status: "no-criteria" as const };
    const issues: Line[] = [];
    const passes: Line[] = [];

    // Turnover
    if (typeof eligibility.minAnnualTurnoverInr === "number" && eligibility.minAnnualTurnoverInr > 0) {
      const effective = profile.isStartup ? 0 : profile.turnoverBand;
      const need = m.short(eligibility.minAnnualTurnoverInr);
      if (effective < eligibility.minAnnualTurnoverInr) {
        issues.push({
          key: profile.isStartup ? "turnoverLowStartup" : "turnoverLow",
          values: { need, band: m.short(profile.turnoverBand) },
        });
      } else {
        passes.push({ key: profile.isStartup ? "turnoverOkStartup" : "turnoverOk", values: { need } });
      }
    }
    // Years
    if (typeof eligibility.yearsRequired === "number" && eligibility.yearsRequired > 0) {
      if (profile.yearsInBusiness < eligibility.yearsRequired && !profile.isStartup) {
        issues.push({ key: "yearsLow", values: { need: eligibility.yearsRequired, have: profile.yearsInBusiness } });
      } else {
        passes.push({ key: profile.isStartup ? "yearsOkStartup" : "yearsOk", values: { need: eligibility.yearsRequired } });
      }
    }
    // Registration
    if (eligibility.registrationTypes && eligibility.registrationTypes.length > 0) {
      const hasOne = eligibility.registrationTypes.some((r) => profile.registrationTypes.some((p) => r.toLowerCase().includes(p.toLowerCase())));
      if (!hasOne) issues.push({ key: "regRequired", values: { types: eligibility.registrationTypes.join(" / ") } });
      else passes.push({ key: "regOk" });
    }
    // MSE reservation
    if (tenderMseReserved && !profile.isMse) {
      issues.push({ key: "mseReserved" });
    } else if (tenderMseReserved && profile.isMse) {
      passes.push({ key: "mseOk" });
    }
    // DSC
    if (!profile.hasDsc) {
      issues.push({ key: "dscNeeded" });
    } else {
      passes.push({ key: "dscOk" });
    }

    const status = issues.length === 0 ? "match" : (passes.length >= issues.length ? "borderline" : "not-match");
    return { status, issues, passes };
  }, [eligibility, profile, tenderMseReserved, m]);

  const toggleReg = (r: string) => setProfile((p) => ({ ...p, registrationTypes: p.registrationTypes.includes(r) ? p.registrationTypes.filter((x) => x !== r) : [...p.registrationTypes, r] }));

  const RESULT: Record<string, string> = { "no-criteria": "noCriteria", match: "match", borderline: "borderline", "not-match": "notMatch" };

  return (
    <Card>
      <p className="ftp-body" style={{ margin: "0 0 16px" }}>
        {t("wizard.privacy")}
      </p>

      <div style={{ display: "grid", gap: 14 }}>
        <div>
          <label htmlFor="elig-turnover" className="ftp-label" style={formLabel}>{t("wizard.turnoverLabel")}</label>
          <select
            id="elig-turnover"
            value={profile.turnoverBand}
            onChange={(e) => setProfile((p) => ({ ...p, turnoverBand: Number(e.target.value) as UserProfile["turnoverBand"] }))}
            className="ftp-input"
            style={{ width: "100%" }}
          >
            {TURNOVER_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(`wizard.turnover.${o.key}`)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="elig-years" className="ftp-label" style={formLabel}>{t("wizard.yearsLabel")}</label>
          <input
            id="elig-years"
            type="number"
            min={0}
            max={50}
            value={profile.yearsInBusiness}
            onChange={(e) => setProfile((p) => ({ ...p, yearsInBusiness: Math.max(0, parseInt(e.target.value || "0", 10)) }))}
            className="ftp-input"
            style={{ width: "100%" }}
          />
        </div>
        <div>
          <div className="ftp-label" style={formLabel} id="elig-reg">{t("wizard.regLabel")}</div>
          <div role="group" aria-labelledby="elig-reg" style={{ display: "flex", flexWrap: "wrap", columnGap: 16 }}>
            {REG_OPTIONS.map((r) => (
              <label key={r.value} style={checkboxLabel}>
                <input type="checkbox" checked={profile.registrationTypes.includes(r.value)} onChange={() => toggleReg(r.value)} style={{ width: 20, height: 20 }} /> {t(`wizard.reg.${r.key}`)}
              </label>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <label style={checkboxLabel}><input type="checkbox" checked={profile.isMse} onChange={(e) => setProfile((p) => ({ ...p, isMse: e.target.checked }))} style={{ width: 20, height: 20 }} /> {t("wizard.isMse")}</label>
          <label style={checkboxLabel}><input type="checkbox" checked={profile.isStartup} onChange={(e) => setProfile((p) => ({ ...p, isStartup: e.target.checked }))} style={{ width: 20, height: 20 }} /> {t("wizard.isStartup")}</label>
          <label style={checkboxLabel}><input type="checkbox" checked={profile.hasDsc} onChange={(e) => setProfile((p) => ({ ...p, hasDsc: e.target.checked }))} style={{ width: 20, height: 20 }} /> {t("wizard.hasDsc")}</label>
        </div>
      </div>

      <div role="status" style={{ marginTop: 20, paddingTop: 14, borderTop: "1px solid var(--ftp-border)" }}>
        <p className="ftp-title">{t(`wizard.result.${RESULT[matches.status]}`)}</p>
        {"passes" in matches && matches.passes && matches.passes.length > 0 && (
          <Lines met title={t("wizard.met")} lines={matches.passes.map((p) => t(`wizard.line.${p.key}`, p.values))} />
        )}
        {"issues" in matches && matches.issues && matches.issues.length > 0 && (
          <Lines title={t("wizard.notMet")} lines={matches.issues.map((p) => t(`wizard.line.${p.key}`, p.values))} />
        )}
        {(tenderStartupExempt || tenderMseReserved) && (
          <p className="ftp-body" style={{ marginTop: 8 }}>
            {tenderStartupExempt && t("wizard.startupNote")}
            {tenderStartupExempt && tenderMseReserved && " "}
            {tenderMseReserved && t("wizard.mseNote")}
          </p>
        )}
      </div>
    </Card>
  );
}

function Lines({ title, lines, met }: { title: string; lines: string[]; met?: boolean }) {
  const Icon = met ? CircleCheck : CircleAlert;
  return (
    <div className="ftp-body" style={{ marginTop: 8 }}>
      <p style={{ fontWeight: 600 }}>{title}</p>
      <ul style={{ listStyle: "none", margin: "4px 0 0", padding: 0, display: "grid", gap: 6 }}>
        {lines.map((l) => (
          <li key={l} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <Icon size={18} aria-hidden style={{ flexShrink: 0, marginTop: 2, color: met ? "var(--ftp-live)" : "var(--ftp-warn)" }} />
            <span>{l}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const formLabel: React.CSSProperties = { display: "block", marginBottom: 4 };
const checkboxLabel: React.CSSProperties = { display: "flex", alignItems: "center", gap: 8, minHeight: 44, fontSize: "var(--ftp-fs-14)", color: "var(--ftp-text)", cursor: "pointer" };
