/**
 * ForThePeople.in — Projects card on the district overview.
 *
 * One line that counts every project ("7 projects: 6 announced or
 * approved, 1 completed"), then the three most active ones with their
 * stage. Rows and stages follow src/lib/civic/project-facts.ts, so the
 * numbers match the Projects page and the glance tile. Renders nothing
 * when the district has no projects.
 *
 * Dec 2026 audit: the old bar was divided by the projects it could draw,
 * so Mandya (none being built, one completed of seven) got a full green
 * bar; the money line added every row, whole national projects included.
 * Both are gone.
 */

"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/client";
import type { InfraProject } from "@/hooks/useRealtimeData";
import { AsOfText } from "@/components/district/ui";
import OverviewCard from "@/components/district/shell/OverviewCard";
import { ProjectsMark } from "@/components/district/shell/overview-art";
import { STAGE_ORDER, projectStage, realProjects, shownProgress, stageCounts } from "@/lib/civic/project-facts";

interface ApiResponse { data: InfraProject[]; meta?: unknown }

const STAGES = ["building", "stalled", "planned", "completed", "cancelled"] as const;

export default function InfraSnippet({
  district, state, base,
}: {
  district: string; state: string; base: string;
}) {
  const { data } = useQuery<ApiResponse>({
    queryKey: ["district", district, "infrastructure", "snippet"],
    queryFn: () => fetch(`/api/data/infrastructure?district=${district}&state=${state}`).then((r) => r.json()),
    staleTime: 5 * 60_000,
  });

  const t = useTranslations("page_snippets.infra");
  const ts = useTranslations("page_infrastructure.v5");
  const f = useFormat();
  const projects = realProjects(data?.data ?? []);
  if (projects.length === 0) return null; // no shell when no data

  const counts = stageCounts(projects);
  const list = STAGES.filter((s) => counts[s] > 0).map((s) => t(`count.${s}`, { n: f.number(counts[s]) })).join(", ");

  // Being built first (furthest along first), then in the Projects page's order.
  const top = [...projects]
    .sort(
      (a, b) =>
        STAGE_ORDER[projectStage(a.status)] - STAGE_ORDER[projectStage(b.status)] ||
        (shownProgress(b) ?? 0) - (shownProgress(a) ?? 0),
    )
    .slice(0, 3);

  // Newest date anyone checked or reported on a project.
  const asOf = projects
    .map((p) => p.lastVerifiedAt ?? p.lastNewsAt ?? null)
    .filter((d): d is string => Boolean(d))
    .sort()
    .pop() ?? null;

  return (
    <OverviewCard hue="orange" mark={<ProjectsMark size={36} />} title={t("title")} href={`${base}/infrastructure`} linkText={t("viewAll")}>
      <p style={{ margin: "0 0 12px", fontSize: 14, lineHeight: "20px", fontWeight: 600, color: "var(--ftp-text)" }}>
        {t("summary", { n: projects.length, list })}
      </p>
      <ul style={{ listStyle: "none", margin: "0 0 12px", padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
        {top.map((p) => {
          const pct = shownProgress(p);
          const stage = ts(`stage.${projectStage(p.status)}`);
          return (
            <li key={p.id} style={{ fontSize: 14, lineHeight: "20px" }}>
              <span lang="en" style={{ display: "block", color: "var(--ftp-text)" }}>{p.name}</span>
              <span style={{ display: "block", fontSize: 13, lineHeight: "18px", color: "var(--ftp-text-2)" }}>
                {pct === null ? stage : t("progress", { pct: f.number(pct), status: stage })}
              </span>
            </li>
          );
        })}
      </ul>
      <AsOfText asOf={asOf} prefix={t("checked")} />
    </OverviewCard>
  );
}
