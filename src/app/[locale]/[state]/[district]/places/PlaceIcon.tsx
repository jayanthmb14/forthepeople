/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// A small line drawing for each kind of old place. Lucide has a castle and a
// church, but no temple tower, dome, cave, gate or step well: those are drawn
// here in the same line style.
"use client";

import { Castle, Church, Landmark, MapPinned, createLucideIcon, type LucideIcon } from "lucide-react";
import { IconChip } from "@/components/district/ui";
import type { PlaceKind } from "@/lib/facts/monuments";

const p = (d: string): ["path", { d: string; key: string }] => ["path", { d, key: d }];

const Temple = createLucideIcon("ftp-temple", [p("M12 2v2"), p("M10 4h4l1 4H9z"), p("M8 8h8l1.5 5h-11z"), p("M5 13h14v9H5z"), p("M10 22v-4a2 2 0 0 1 4 0v4")]);
const Dome = createLucideIcon("ftp-dome", [p("M12 2v3"), p("M5 13c0-4.5 4-5 7-8 3 3 7 3.5 7 8z"), p("M4 13h16v9H4z"), p("M10 22v-4a2 2 0 0 1 4 0v4")]);
const Cave = createLucideIcon("ftp-cave", [p("M2 21 6 9l4-5 5 2 4 6 3 9z"), p("M8 21v-4a4 4 0 0 1 8 0v4")]);
const Gate = createLucideIcon("ftp-gate", [p("M3 22V7h18v15z"), p("M8 22v-6a4 4 0 0 1 8 0v6"), p("M3 7V3h4v4"), p("M10 7V3h4v4"), p("M17 7V3h4v4")]);
const Bridge = createLucideIcon("ftp-bridge", [p("M2 8h20"), p("M3 8v11"), p("M21 8v11"), p("M3 19a4.5 4.5 0 0 1 9 0 4.5 4.5 0 0 1 9 0")]);
const Steps = createLucideIcon("ftp-steps", [p("M3 4h4v4h4v4h4v4h4v4h2"), p("M3 4v16h16")]);

const ICON: Record<PlaceKind, LucideIcon> = {
  temple: Temple,
  dome: Dome,
  cave: Cave,
  gate: Gate,
  bridge: Bridge,
  steps: Steps,
  fort: Castle,
  church: Church,
  building: Landmark,
  site: MapPinned,
};

export default function PlaceIcon({ kind, size = 44 }: { kind: PlaceKind; size?: number }) {
  return <IconChip icon={ICON[kind]} size={size} />;
}
