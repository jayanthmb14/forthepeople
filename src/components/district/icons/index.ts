/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// District slug → its landmark drawing. Use them through
// src/components/district/DistrictLandmark.tsx.
import type React from "react";
import { SugarCaneIcon, type DistrictIconProps } from "./SugarCaneIcon";
import { CharminarIcon } from "./CharminarIcon";
import { IndiaGateIcon } from "./IndiaGateIcon";
import { GatewayOfIndiaIcon } from "./GatewayOfIndiaIcon";
import { HowrahBridgeIcon } from "./HowrahBridgeIcon";
import { CircuitIcon } from "./CircuitIcon";
import { MysorePalaceIcon } from "./MysorePalaceIcon";
import { ImambaraIcon } from "./ImambaraIcon";
import { ShaniwarWadaIcon } from "./ShaniwarWadaIcon";
import { MarinaTempleIcon } from "./MarinaTempleIcon";

export type { DistrictIconProps };

export const DISTRICT_ICONS: Record<string, React.FC<DistrictIconProps>> = {
  mandya: SugarCaneIcon,
  hyderabad: CharminarIcon,
  "new-delhi": IndiaGateIcon,
  mumbai: GatewayOfIndiaIcon,
  kolkata: HowrahBridgeIcon,
  "bengaluru-urban": CircuitIcon,
  mysuru: MysorePalaceIcon,
  lucknow: ImambaraIcon,
  pune: ShaniwarWadaIcon,
  chennai: MarinaTempleIcon,
};
