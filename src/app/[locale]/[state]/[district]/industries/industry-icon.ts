/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The icon for a place of work: first from plain words in its (English) name,
// then from the kind the source gives it. It only draws; the words stay.
import {
  Building2, Car, Castle, Clapperboard, Factory, FlaskConical, Gem, Laptop, Leaf, LineChart, Newspaper, Palette, PartyPopper,
  PawPrint, Pickaxe, Presentation, Rocket, Shield, Ship, Shirt, Stethoscope, Store, TreePine, Warehouse, type LucideIcon,
} from "lucide-react";

const NAME: [RegExp, LucideIcon][] = [
  [/stock exchange/i, LineChart],
  [/diamond|jewel|\bgold\b/i, Gem],
  [/\bfilm\b|bollywood|kollywood|tollywood/i, Clapperboard],
  [/shipbuild|\bport\b/i, Ship],
  [/aerospace|defence/i, Shield],
  [/automobile|\bauto\b/i, Car],
  [/textile|\bsilk\b|chikan|\bjute\b|handloom|saree/i, Shirt],
  [/pharma|biotech|genome/i, FlaskConical],
  [/national park|tiger reserve|sanctuary/i, TreePine],
  [/\bzoo\b/i, PawPrint],
  [/palace|temple|\bfort\b/i, Castle],
  [/\btea\b/i, Leaf],
];

const KIND: [RegExp, LucideIcon][] = [
  [/startup|incubator/, Rocket],
  [/information technology|\bit\b|\bsez\b/, Laptop],
  [/financ/, LineChart],
  [/entertain|creative/, Clapperboard],
  [/pharma|biotech/, FlaskConical],
  [/medical|health/, Stethoscope],
  [/logistic|\bport\b/, Ship],
  [/defence/, Shield],
  [/exhibition/, Presentation],
  [/publish|media/, Newspaper],
  [/handicraft/, Palette],
  [/textile/, Shirt],
  [/wildlife|eco/, TreePine],
  [/cultur/, PartyPopper],
  [/tourism|religious/, Castle],
  [/mining|quarry/, Pickaxe],
  [/market|trad|bazaar/, Store],
  [/industrial|estate|msme/, Warehouse],
  [/manufactur|factory|industry|cluster|fmcg/, Factory],
  [/heritage/, Castle],
  [/commercial|business/, Building2],
];

export function industryIcon(p: { name: string; type?: string | null; category?: string | null }): LucideIcon {
  const byName = NAME.find(([re]) => re.test(p.name));
  if (byName) return byName[1];
  for (const kind of [p.type, p.category]) {
    const text = (kind ?? "").toLowerCase().replace(/_/g, " ");
    const hit = text && KIND.find(([re]) => re.test(text));
    if (hit) return hit[1];
  }
  return /bazaar|market/i.test(p.name) ? Store : Building2;
}
