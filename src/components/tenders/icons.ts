/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The icons of the tender pages. What is being bought is read from plain
// words in the published (English) title and category; the icon only draws
// it, the title stays as published. A title without a known word gets a
// sheet of paper.
import {
  Antenna, Beaker, Building2, CalendarCheck, CalendarClock, CalendarPlus, Cctv, CloudCog, Droplets, FilePen, FileSpreadsheet,
  FileText, Flag, Gavel, HardHat, HeartPulse, IndianRupee, Landmark, MailOpen, Microscope, Monitor, Package, Printer, Repeat,
  Ruler, ShieldCheck, ShoppingCart, Timer, TrainFront, Trees, Truck, UserCheck, UserRound, Users, Utensils, Wrench, Zap, type LucideIcon,
} from "lucide-react";

const PURCHASE: [RegExp, LucideIcon][] = [
  [/manpower|housekeeping|security (guard|service|agency)|outsourc/i, Users],
  [/garden|horticultur|\btrees?\b|plantation/i, Trees],
  [/cctv|surveillance/i, Cctv],
  [/phone|telecom|\bpbx\b/i, Antenna],
  [/breathing apparatus|safety|fire ?(fighting|extinguisher|alarm)/i, ShieldCheck],
  [/microscop|spectro|chromatograph|\bgcms?\b|scanner|analy[sz]er/i, Microscope],
  [/laborator|chemical|solution|solvent|pigment|resin|linseed|reagent|\bgas(es)?\b/i, Beaker],
  [/medicin|drug|surgical|hospital equipment|ambulance/i, HeartPulse],
  [/software|computer|laptop|server|\bit\b (hardware|service|infra)|website/i, Monitor],
  [/cloud|digiti[sz]/i, CloudCog],
  [/print(ing|er)|stationery/i, Printer],
  [/electric|transformer|solar|street ?light|generator|\bups\b/i, Zap],
  [/water|pipe ?line|borewell|sewer|drain/i, Droplets],
  [/transport|vehicle|logistics|hiring of/i, Truck],
  [/cater|canteen|food grain/i, Utensils],
  [/maintenance|repair|\bamc\b|\bcamc\b|servicing|retrofit/i, Wrench],
  [/construct|\broads?\b|bridge|building|civil work|renovat|flooring|roof/i, HardHat],
  [/auction|sale of|disposal|scrap/i, Gavel],
  [/supply|procure|purchase|fabrication|\barc\b/i, Package],
];

export function purchaseIcon(title: string, category?: string | null): LucideIcon {
  for (const text of [title, category ?? ""]) {
    const hit = PURCHASE.find(([re]) => re.test(text));
    if (hit) return hit[1];
  }
  return FileText;
}

/** A tender portal, by who runs it. */
export function portalIcon(p: { name: string; kind: string }): LucideIcon {
  if (/rail|ireps/i.test(p.name)) return TrainFront;
  if (/marketplace|\bgem\b/i.test(p.name)) return ShoppingCart;
  if (/defen[cs]e/i.test(p.name)) return ShieldCheck;
  return p.kind === "central" ? Landmark : Building2;
}

const FLAG: Record<string, LucideIcon> = {
  SINGLE_BIDDER: UserRound,
  SHORT_WINDOW: Timer,
  PRICE_HIT_RATE: IndianRupee,
  REPEAT_WINNER: Repeat,
  RETENDERED: Repeat,
  RESTRICTIVE_TURNOVER: Ruler,
  DIRECT_NOMINATION: UserCheck,
};
export const flagIcon = (type: string): LucideIcon => FLAG[type] ?? Flag;

const CHANGE: Record<string, LucideIcon> = {
  DEADLINE_EXTENSION: CalendarClock,
  ELIGIBILITY_CHANGE: UserCheck,
  VALUE_CHANGE: IndianRupee,
  SCOPE_CHANGE: Ruler,
};
export const changeIcon = (type: string): LucideIcon => CHANGE[type] ?? FilePen;

const EVENT: Record<string, LucideIcon> = {
  PUBLISHED: CalendarPlus,
  PRE_BID: Users,
  CORRIGENDUM: FilePen,
  CLOSING: CalendarClock,
  OPENING_TECH: MailOpen,
  OPENING_FIN: IndianRupee,
  AWARD: Gavel,
  CONTRACT: FileText,
  COMPLETION: CalendarCheck,
};
export const eventIcon = (type: string): LucideIcon => EVENT[type] ?? CalendarClock;

const DOCUMENT: Record<string, LucideIcon> = {
  BOQ: FileSpreadsheet,
  TECH_SPEC: Ruler,
  CORRIGENDUM: FilePen,
  AOC: Gavel,
  ELIGIBILITY: UserCheck,
};
export const documentIcon = (type: string): LucideIcon => DOCUMENT[type] ?? FileText;
