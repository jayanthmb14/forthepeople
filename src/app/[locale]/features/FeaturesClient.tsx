/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// /features — "What could be built next, and how do I ask for something?"
// The ideas in order of votes, each with its vote button, then the form for a
// new idea (#share-idea; the home page links to it). Idea titles and
// descriptions come from the database as stored. Text: "page_features".
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ThumbsUp } from "lucide-react";
import SuggestionForm from "@/components/features/SuggestionForm";
import { EmptyState, ErrorBlock, LoadingShell, ModulePage, Section, ToolbarButton } from "@/components/district/ui";
import PlainList from "@/components/site/PlainList";
import SiteHeader from "@/components/site/SiteHeader";
import styles from "@/components/site/site.module.css";
import { useFormat } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { formProblem } from "@/lib/form-problem";
import { featuresUrl } from "@/lib/page-queries";

interface Feature {
  id: string;
  title: string;
  description: string;
  votes: number;
  status: "proposed" | "in-progress" | "completed";
}

/** Ideas this browser has voted for. */
const VOTED_KEY = "ftp_votes";
function votedBefore(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    return new Set(JSON.parse(localStorage.getItem(VOTED_KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export default function FeaturesClient() {
  const t = useTranslations("page_features");
  const { number } = useFormat();
  const { data, isLoading, error, refetch } = useQuery<{ features: Feature[] }>(apiQuery<{ features: Feature[] }>(featuresUrl));
  const [voted, setVoted] = useState<Set<string>>(votedBefore);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [voting, setVoting] = useState<string | null>(null);
  // A vote the server did not take: say so next to the button that was pressed.
  const [refused, setRefused] = useState<{ id: string; text: string } | null>(null);

  const ideas = (data?.features ?? []).map((f) => ({ ...f, votes: counts[f.id] ?? f.votes }));
  const votes = ideas.reduce((sum, f) => sum + f.votes, 0);

  async function vote(id: string) {
    if (voted.has(id) || voting) return;
    setVoting(id);
    setRefused(null);
    try {
      const res = await fetch(`/api/features?id=${id}`, { method: "POST" });
      const body = (await res.json()) as { success?: boolean; votes?: number };
      // 409: this browser voted for it before, so show it as voted.
      if ((res.ok && body.success) || res.status === 409) {
        if (body.votes !== undefined) setCounts((c) => ({ ...c, [id]: body.votes! }));
        const next = new Set(voted).add(id);
        setVoted(next);
        localStorage.setItem(VOTED_KEY, JSON.stringify([...next]));
      } else {
        setRefused({ id, text: t({ limit: "voteLimit", off: "voteOff", check: "voteFailed", failed: "voteFailed" }[formProblem(res.status)]) });
      }
    } catch {
      setRefused({ id, text: t("voteFailed") });
    }
    setVoting(null);
  }

  return (
    <main id="main-content" tabIndex={-1}>
      <ModulePage>
        <SiteHeader
          title={t("title")}
          description={t("description")}
          meta={votes > 0 ? t("summary", { votes: number(votes), ideas: ideas.length }) : undefined}
        />

        {isLoading ? (
          <LoadingShell rows={6} />
        ) : error ? (
          <ErrorBlock onRetry={() => refetch()} />
        ) : ideas.length === 0 ? (
          <EmptyState title={t("emptyTitle")} body={t("emptyBody")} />
        ) : (
          <PlainList
            first={8}
            label={t("title")}
            rows={ideas.map((f) => {
              const mine = voted.has(f.id);
              return {
                key: f.id,
                title: f.title,
                text: (
                  <>
                    {f.status !== "proposed" && <strong>{t(`status_${f.status}`)}. </strong>}
                    {f.description}
                    {refused?.id === f.id && <p role="alert" className={styles.error}>{refused.text}</p>}
                  </>
                ),
                aside: (
                  <ToolbarButton
                    icon={ThumbsUp}
                    onClick={() => vote(f.id)}
                    disabled={voting === f.id || f.status === "completed"}
                    pressed={mine}
                    ariaLabel={t(mine ? "votedAria" : "voteAria", { title: f.title, n: f.votes })}
                  >
                    {number(f.votes)}
                  </ToolbarButton>
                ),
              };
            })}
          />
        )}

        <Section id="share-idea" title={t("shareTitle")}>
          <p className="ftp-body" style={{ marginBottom: 16 }}>{t("shareBody")}</p>
          <SuggestionForm />
        </Section>
      </ModulePage>
    </main>
  );
}
