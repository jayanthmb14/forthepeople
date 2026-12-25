/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART_AXIS, chartTooltipStyle } from "@/components/district/visuals";
import { HEIGHT } from "./index";
import { splitAtGaps } from "./segments";

interface Props {
  /** `at` is the time in milliseconds: a week without readings is as wide as any other week. */
  data: Array<{ at: number }>;
  lines: Array<{ key: string; name: string; stroke: string; strokeDasharray?: string }>;
  axisDay: (at: number) => string;
  fullDay: (at: number) => string;
  axisValue: (v: number) => string;
  value: (v: number) => string;
  yWidth: number;
  yDomain?: [number, number];
}

export default function TimeLines({ data, lines, axisDay, fullDay, axisValue, value, yWidth, yDomain }: Props) {
  // One line per run of readings: nothing is drawn across weeks without any.
  const { data: points, runs } = splitAtGaps(data, lines.map((l) => l.key));
  return (
    <div dir="ltr">
      <ResponsiveContainer width="100%" height={HEIGHT}>
        <LineChart accessibilityLayer={false} data={points} margin={{ top: 5, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--ftp-border)" vertical={false} />
          <XAxis dataKey="at" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={axisDay} tick={CHART_AXIS} stroke="var(--ftp-border)" interval="preserveStartEnd" minTickGap={24} />
          <YAxis tick={CHART_AXIS} stroke="var(--ftp-border)" width={yWidth} domain={yDomain} tickFormatter={(v) => axisValue(Number(v))} />
          <Tooltip contentStyle={chartTooltipStyle} formatter={(v, name) => [value(Number(v)), name]} labelFormatter={(v) => fullDay(Number(v))} />
          {runs.map((run) => {
            const { name, stroke, strokeDasharray } = lines.find((l) => l.key === run.of)!;
            return (
              <Line key={run.key} dataKey={run.key} name={name} stroke={stroke} strokeDasharray={strokeDasharray} strokeWidth={2} dot={run.points === 1 ? { r: 3, fill: stroke, strokeWidth: 0 } : false} connectNulls isAnimationActive={false} />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
