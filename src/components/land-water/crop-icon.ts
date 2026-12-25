/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The small line picture of a crop: its family (grain, pulse, fruit, leaf,
// vegetable, spice, sweet), read from AGMARKNET's English name. It only
// decorates the name beside it; a name we do not know gets a seedling.

import { Apple, Banana, Bean, Candy, Carrot, Cherry, Citrus, Flame, Flower2, Grape, LeafyGreen, Nut, Popcorn, Salad, Sprout, TreePalm, Wheat, type LucideIcon } from "lucide-react";

/** First match wins, so the narrow names stand before the wide ones. */
const FAMILY: ReadonlyArray<[RegExp, LucideIcon]> = [
  [/arecanut|coconut|copra|dates|\bpalm/i, TreePalm],
  [/chill|pepper|ginger|turmeric|cardamom|cumin|garlic|clove|cinnamon|coriander seed|soanf|ajwan|mustard/i, Flame],
  [/leaves|leafy|spinach|amaranth|cabbage|onion green|methi|pudina|coriander|curry leaf/i, LeafyGreen],
  [/jaggery|\bgur\b|sugar/i, Candy],
  [/maize|sweet ?corn/i, Popcorn],
  [/nut\b|nuts\b|groundnut|almond|cashew/i, Nut],
  [/paddy|rice|wheat|ragi|jowar|bajra|millet|barley|sorghum/i, Wheat],
  [/bean|\bdal\b|gram|peas?\b|lentil|cowpea|guar|soya|masur|moong|\btur\b/i, Bean],
  [/banana|plantain/i, Banana],
  [/grape/i, Grape],
  [/lime|lemon|orange|mousambi|citrus/i, Citrus],
  [/cherry/i, Cherry],
  [/apple|mango|guava|papaya|pomegranate|sapota|melon|seetapal|borehannu|fruit|jack|amla/i, Apple],
  [/carrot|beet|radish|potato|yam|colacasia|gadde|onion|knool/i, Carrot],
  [/flower|rose|jasmine|marigold|lily|chrysanthemum/i, Flower2],
  [/gourd|pumpkin|brinjal|tomato|capsicum|cucumber|drumstick|finger|bhindi|vegetable|tinda|chow chow|thondekai|badnekai/i, Salad],
];

export function cropIcon(name: string): LucideIcon {
  // "Cauliflower" is a vegetable, not a flower; "Pineapple" is no apple but is a fruit.
  if (/cauliflower/i.test(name)) return Salad;
  return FAMILY.find(([re]) => re.test(name))?.[1] ?? Sprout;
}
