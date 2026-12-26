/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One picture for each product: an emoji, or a small drawing where no emoji
// shows the thing (sugar cane, white jasmine, incense sticks, bangles).
"use client";

import { createLucideIcon, Flower, type LucideIcon } from "lucide-react";
import { SugarCaneIcon } from "@/components/district/icons/SugarCaneIcon";
import s from "./made-here.module.css";

const p = (d: string): ["path", { d: string; key: string }] => ["path", { d, key: d }];
const Incense = createLucideIcon("ftp-incense", [p("M4 21h16"), p("M9 21 8 11"), p("M15 21l1-10"), p("M12 21V9"), p("M12 6c-2-1.5 2-2.5 0-4"), p("M7.5 8c-1.5-1.2 1.5-2 0-3.2"), p("M16.5 8c-1.5-1.2 1.5-2 0-3.2")]);
const Bangles = createLucideIcon("ftp-bangles", [p("M9 3a6 7 0 1 0 0 14A6 7 0 1 0 9 3z"), p("M15 7a6 7 0 1 0 0 14 6 7 0 1 0 0-14z"), p("M9 5.5v.01"), p("M15 9.5v.01"), p("M18.5 14v.01"), p("M5.5 10v.01")]);

const DRAWN: Record<string, LucideIcon> = { jasmine: Flower, incense: Incense, "lac-bangles": Bangles };
const EMOJI: Record<string, string> = {
  "auto-refurb": "🔧",
  software: "💻",
  "silk-sarees": "🥻",
  rice: "🍚",
  electronics: "🔌",
  "rosewood-inlay": "🪵",
  gems: "💎",
  leather: "👞",
  seafood: "🐟",
  engineering: "⚙️",
  "frozen-food": "🧊",
  "auto-parts": "🚗",
  "gold-jewellery": "💍",
  chikan: "🧵",
  zardozi: "🪡",
  "leather-goods": "👜",
  "kids-wear": "👕",
  bakery: "🍞",
  banana: "🍌",
  tomato: "🍅",
  snacks: "🥟",
  mango: "🥭",
  "betel-leaf": "🍃",
  "mysore-silk": "🥻",
  paintings: "🖼️",
  ganjifa: "🎴",
  "sandalwood-oil": "🧴",
  "sandal-soap": "🧼",
  "blue-grapes": "🍇",
  "rose-onion": "🧅",
  pagadi: "👳",
  haleem: "🍲",
};

export default function ProductPicture({ product }: { product: string }) {
  const Drawn = DRAWN[product];
  return (
    <span aria-hidden className={s.picture}>
      {product === "jaggery" ? <SugarCaneIcon size={38} /> : Drawn ? <Drawn size={34} /> : <span className="ftp-emoji">{EMOJI[product] ?? "🧺"}</span>}
    </span>
  );
}
