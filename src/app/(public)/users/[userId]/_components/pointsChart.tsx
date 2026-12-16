"use client";

import type { FC } from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  XAxis,
  YAxis,
} from "recharts";

export interface PointsBar {
  name: string;
  points: number;
  selected: boolean;
}

const initialSize = {
  width: 320,
  height: 256,
};

const barColor = (selected: boolean) =>
  selected ? "var(--primary)" : "color-mix(in oklch, var(--foreground) 16%, transparent)";

const PointsTooltip = ({ active, payload }: TooltipContentProps) => {
  const item = payload.at(0);

  if (!active || !item) {
    return null;
  }

  return (
    <div className="flex min-w-32 items-center justify-between rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs shadow-card">
      <span className="text-muted-foreground">Points</span>
      <span className="font-mono font-medium tabular-nums">{item.value?.toLocaleString()}</span>
    </div>
  );
};

export const PointsChart: FC<{ bars: ReadonlyArray<PointsBar> }> = ({ bars }) => {
  const chartData = bars.map((bar) => ({
    ...bar,
    fill: barColor(bar.selected),
  }));

  return (
    <>
      <table className="sr-only">
        <caption>Points compared to others</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.name}>
              <th scope="row">
                {bar.name}
                {bar.selected && " (shown profile)"}
              </th>
              <td>{bar.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div aria-hidden="true" className="h-64 w-full text-xs">
        <ResponsiveContainer initialDimension={initialSize}>
          <BarChart
            data={chartData}
            layout="vertical"
            accessibilityLayer={false}
            margin={{
              left: 0,
              right: 16,
            }}
          >
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="name"
              width={96}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)" }}
            />
            <Tooltip cursor={false} content={PointsTooltip} />
            <Bar dataKey="points" radius={6} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
};
