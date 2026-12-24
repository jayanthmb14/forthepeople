/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART_AXIS, chartTooltipStyle } from "@/components/district/visuals";
import { HEIGHT } from "./index";

interface Props {
  data: Array<{ label: string; longLabel?: string }>;
  bars: Array<{ key: string; name: string; fill: string }>;
  axisValue: (v: number) => string;
  value: (v: number) => string;
  yWidth: number;
}

export default function PairBars({ data, bars, axisValue, value, yWidth }: Props) {
  return (
    <div dir="ltr">
      <ResponsiveContainer width="100%" height={HEIGHT}>
        <BarChart accessibilityLayer={false} data={data} margin={{ top: 5, right: 8, bottom: 5, left: 0 }} barGap={3}>
          <CartesianGrid stroke="var(--ftp-border)" vertical={false} />
          <XAxis dataKey="label" tick={CHART_AXIS} interval="preserveStartEnd" minTickGap={24} tickLine={false} />
          <YAxis tick={CHART_AXIS} width={yWidth} tickCount={4} tickLine={false} axisLine={false} tickFormatter={(v) => axisValue(Number(v))} />
          <Tooltip
            contentStyle={chartTooltipStyle}
            cursor={{ fill: "var(--ftp-surface-2)" }}
            formatter={(v, name) => [value(Number(v)), name]}
            labelFormatter={(label, payload) => payload?.[0]?.payload?.longLabel ?? label}
          />
          {bars.map(({ key, ...bar }) => (
            <Bar key={key} dataKey={key} {...bar} radius={[2, 2, 0, 0]} isAnimationActive={false} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
