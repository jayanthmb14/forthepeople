/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Ask the government (File RTI): how do I ask an office for information, and
// when must it answer?
//   one sentence (what an RTI is, the 30 days, the fee) → pick a letter; its
//   sheet has the address and the text to copy → how to send it → the time
//   limits in the RTI Act, with a date picker that works out the reader's own.
//
// Letters: useRTI() → data.templates, shown as stored. The stored "tips" are
// not shown: they hold reply times and claims about offices with no source.
"use client";

import { use, useCallback, useState } from "react";
import { copyText } from "@/lib/copy-text";
import { useTranslations } from "next-intl";
import { Banknote, CalendarClock, Check, Copy, Globe, Landmark, Mail, PenLine } from "lucide-react";
import { ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, PrimaryButton, Section, useShowAll } from "@/components/district/ui";
import { CountdownBar, HowItWorks } from "@/components/district/visuals";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import RtiTimeline from "@/components/district/civic/RtiTimeline";
import rti from "@/components/district/civic/rti-timeline.module.css";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { SheetBlock, SheetNote, SheetSmall } from "@/components/services-2/kit";
import { letterIcon } from "@/components/services-2/kind-icons";
import { Row, Rows } from "@/components/services-2/rows";
import { useSourceName } from "@/hooks/useSourceName";
import { useRTI } from "@/hooks/useRealtimeData";
import { getLanguage } from "@/i18n/languages";
import { useFormat, useModuleText } from "@/i18n/client";
import { getStateConfig } from "@/lib/constants/state-config";
import { rtiDeadlines } from "@/lib/civic/rti";
import { scriptLang } from "@/lib/utils/script-lang";

const RTI_ONLINE = "https://rtionline.gov.in";
const RTI_ACT = "https://rti.gov.in";
const FIRST_SHOWN = 8;
/** The blank letter, which every district has. */
const OWN = "own";

/** A letter as it is copied: plain text with its line breaks. */
function Letter({ text, lang }: { text: string; lang?: string }) {
  return (
    <div lang={lang} className="ftp-card ftp-body" style={{ padding: 16, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
      {text}
    </div>
  );
}

export default function FileRTIPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_file-rti");
  const f = useFormat();
  const mt = useModuleText();
  const config = getStateConfig(state, district);
  const commissionEn = config?.stateInformationCommission ?? "State Information Commission";
  const commission = useSourceName()(commissionEn);
  const { data, isLoading, error } = useRTI(district, state);
  const [openId, setOpenId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [sentOn, setSentOn] = useState("");
  const closeSheet = useCallback(() => {
    setOpenId(null);
    setCopied(false);
    setCopyFailed(false);
  }, []);

  const letters = (data?.data?.templates ?? []).filter((x) => x.active);
  const list = useShowAll(letters, FIRST_SHOWN);
  const open = letters.find((x) => x.id === openId) ?? null;
  const text = open ? open.templateText : t("ownLetter");

  const copy = async () => {
    const ok = await copyText(text);
    setCopied(ok);
    setCopyFailed(!ok);
  };

  const due = rtiDeadlines(sentOn);
  const longDate = (d: Date) => f.date(d, { day: "numeric", month: "long", year: "numeric" });
  const bold = (c: React.ReactNode) => <strong>{c}</strong>;

  return (
    <ModulePage>
      <PageHeader title={mt.label("file-rti")} description={t.rich("answer", { b: bold })} source={{ label: t("actSource"), href: RTI_ACT }} />

      <Section title={t("pickTitle")}>
        {isLoading && <LoadingShell rows={3} />}
        {error && <ErrorBlock />}
        {!isLoading && (
          <>
            <Rows label={t("pickTitle")}>
              {list.rows.map((x) => {
                const local = x.topicLocal && scriptLang(x.topicLocal) === locale ? x.topicLocal : null;
                return (
                  <Row
                    key={x.id}
                    media={<IconChip icon={letterIcon(x.topic, x.department)} size={36} />}
                    title={local ?? x.topic}
                    titleLang={local ? locale : "en"}
                    sub={x.department}
                    subLang="en"
                    onOpen={() => setOpenId(x.id)}
                  />
                );
              })}
              <Row media={<IconChip icon={PenLine} size={36} />} title={t("ownTitle")} sub={t("ownSub")} onOpen={() => setOpenId(OWN)} />
            </Rows>
            {list.button}
          </>
        )}
      </Section>

      <Section title={t("sendTitle")}>
        <HowItWorks steps={(["post1", "post2", "post3", "post4"] as const).map((k) => ({ title: t(k) }))} />
        <div style={{ marginTop: 12 }}>
          <Rows>
            <Row media={<IconChip icon={Globe} size={36} />} title={t("fileOnline")} sub={t("onlineWho")} href={RTI_ONLINE} />
          </Rows>
        </div>
      </Section>

      <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />

      <Section title={t("timelineTitle")}>
        <RtiTimeline state={state} district={district} />
        <div className="ftp-card ftp-edge-top" style={{ padding: 16, marginTop: 16, display: "flex", gap: 12 }}>
          <IconChip icon={CalendarClock} size={40} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <label htmlFor="rti-sent-on" className="ftp-title" style={{ display: "block", marginBottom: 8 }}>
              {t("sentOnLabel")}
            </label>
            <input
              id="rti-sent-on"
              type="date"
              className={`ftp-input ${rti.date}`}
              value={sentOn}
              onChange={(e) => setSentOn(e.target.value)}
              aria-describedby="rti-sent-result"
            />
            <div id="rti-sent-result" aria-live="polite" style={{ marginTop: 8 }}>
              {due ? (
                <CountdownBar
                  start={due.sent}
                  target={due.replyBy}
                  label={t("replyBy", { date: longDate(due.replyBy) })}
                  sub={t.rich("appealBy", { date: longDate(due.appealBy), b: bold })}
                />
              ) : (
                <p className="ftp-label" style={{ fontWeight: 400 }}>{t("sentOnHint")}</p>
              )}
            </div>
          </div>
        </div>
        {config?.rtiPortalUrl && (
          <div style={{ marginTop: 12 }}>
            <Rows>
              <Row media={<IconChip icon={Landmark} size={36} />} title={commission} sub={t("commissionSub")} href={config.rtiPortalUrl} />
            </Rows>
          </div>
        )}
      </Section>

      <TopicNext locale={locale} state={state} district={district} topic="file-rti" />
      <PageEnd module="file-rti" locale={locale} state={state} district={district} compare={false} />

      {openId && (open || openId === OWN) && (
        <DetailSheet
          open
          onClose={closeSheet}
          icon={open ? letterIcon(open.topic, open.department) : PenLine}
          title={open ? open.topic : t("ownTitle")}
          titleLang={open ? "en" : undefined}
          footer={
            <>
              {copyFailed && <p role="alert" className="ftp-body" style={{ marginBottom: 8 }}>{t("copyFailed")}</p>}
              <PrimaryButton icon={copied ? Check : Copy} onClick={copy}>
                {copied ? t("copied") : t("copyText")}
              </PrimaryButton>
            </>
          }
        >
          {open ? (
            <DetailList
              rows={[
                { icon: Mail, label: t("to"), value: [open.pioName, open.pioAddress].filter(Boolean).join(", ") || open.department, lang: "en" },
                { icon: Banknote, label: t("feeLabel"), value: open.feeAmount },
              ]}
            />
          ) : (
            <SheetNote>{t("ownHow")}</SheetNote>
          )}
          <SheetBlock title={t("applicationText")}>
            <Letter text={text} lang={open ? scriptLang(text) ?? "en" : undefined} />
          </SheetBlock>
          {open?.templateTextLocal && (
            <SheetBlock title={t("inLanguage", { language: getLanguage(scriptLang(open.templateTextLocal)).native })}>
              <Letter text={open.templateTextLocal} lang={scriptLang(open.templateTextLocal)} />
            </SheetBlock>
          )}
          {open && <SheetSmall>{t("checkAddress")}</SheetSmall>}
          <p aria-live="polite" className="sr-only">{copied ? t("copiedLive") : ""}</p>
        </DetailSheet>
      )}
    </ModulePage>
  );
}
