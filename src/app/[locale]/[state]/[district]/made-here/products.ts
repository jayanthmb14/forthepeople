/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The products of the "made-here" facts: one key for each thing, however the
// three lists print it. "Jaggery" stands in two lists for Mandya, and is one
// card with two marks. A line that names two crafts becomes two cards.
// Names and one-line explanations: page_made-here ("name.*", "what.*").
import type { AreaKey, FactRow } from "@/lib/facts";

/** The three lists, in the order the page shows them. */
export const MARKS = ["odop", "food", "gi"] as const;
export type Mark = (typeof MARKS)[number];

const MARK_OF: Record<string, Mark> = { "odop-dpiit": "odop", "odop-food-pmfme": "food", "gi-product": "gi" };

/** The words of the lists → our key. Left out: "(primary)" and "(secondary)". */
const KEYS: Record<string, readonly string[]> = {
  "Automobile refurbishing component": ["auto-refurb"],
  "IT/ITES and R&D": ["software"],
  "Handloom silk sarees": ["silk-sarees"],
  Jaggery: ["jaggery"],
  "Rice based products": ["rice"],
  ESDM: ["electronics"],
  "Rosewood inlay art": ["rosewood-inlay"],
  "Gems and jewellery": ["gems"],
  Leather: ["leather"],
  "Marine produce": ["seafood"],
  "Marine products": ["seafood"],
  "Engineering goods": ["engineering"],
  "Frozen food": ["frozen-food"],
  "Engineering and auto components": ["auto-parts"],
  "Studded gold jewellery": ["gold-jewellery"],
  "Chikankari and Zari Zardozi": ["chikan", "zardozi"],
  "Leather goods": ["leather-goods"],
  "Kids wear / readymade garments": ["kids-wear"],
  "Bakery products": ["bakery"],
  Banana: ["banana"],
  Tomato: ["tomato"],
  "Ready to eat (snacks and savouries)": ["snacks"],
  Mango: ["mango"],
  "Mysore Betel Leaf": ["betel-leaf"],
  "Mysore Malligae (jasmine)": ["jasmine"],
  "Mysore Silk": ["mysore-silk"],
  "Mysore Rosewood Inlay": ["rosewood-inlay"],
  "Mysore Traditional Paintings": ["paintings"],
  "Ganjifa Cards of Mysore": ["ganjifa"],
  "Mysore Agarbathi": ["incense"],
  "Mysore Sandalwood Oil": ["sandalwood-oil"],
  "Mysore Sandal Soap": ["sandal-soap"],
  "Bangalore Blue Grapes": ["blue-grapes"],
  "Bangalore Rose Onion": ["rose-onion"],
  "Puneri Pagadi": ["pagadi"],
  "Hyderabad Haleem": ["haleem"],
  "Hyderabad Lac Bangles": ["lac-bangles"],
  "Lucknow Chikan Craft": ["chikan"],
  "Lucknow Zardozi": ["zardozi"],
};

export interface Product {
  key: string;
  marks: Mark[];
}

export interface ProductGroup {
  /** Set only for Mumbai, whose two districts have their own products. */
  area: AreaKey | null;
  products: Product[];
}

/** Keys of one line of a list. Stops the build on a new line that has no words yet. */
export function productKeys(value: string): readonly string[] {
  const keys = KEYS[value.replace(/ \((?:primary|secondary)\)$/, "")];
  if (!keys) throw new Error(`made-here: no key for "${value}" (products.ts)`);
  return keys;
}

/** The rows of a district as cards: each product once, with every list it is on. */
export function productGroups(rows: FactRow[]): ProductGroup[] {
  const twoDistricts = rows.some((r) => /suburban/i.test(r.area));
  const groups: ProductGroup[] = [];
  for (const r of rows) {
    const mark = MARK_OF[r.metric];
    if (!mark) continue;
    const area: AreaKey | null = twoDistricts ? (/suburban/i.test(r.area) ? "mumbai-suburban" : "mumbai-city") : null;
    let group = groups.find((g) => g.area === area);
    if (!group) groups.push((group = { area, products: [] }));
    for (const key of productKeys(String(r.value))) {
      const known = group.products.find((p) => p.key === key);
      if (!known) group.products.push({ key, marks: [mark] });
      else if (!known.marks.includes(mark)) known.marks.push(mark);
    }
  }
  return groups;
}
