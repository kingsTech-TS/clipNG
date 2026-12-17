"use client";

import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import type { SeriesPoint } from "@/lib/api/types";
import { formatShortDay } from "@/lib/format";

/**
 * Single-series charts in the reference image's style (implement.md §2.6), following the dataviz
 * method: one series → no legend; 2px line; rounded bar tops; hover tooltip; an sr-only table view.
 * Series colour is validated per surface: Coral-500 on Navy, Coral-700 on Cream (≥3:1).
 * Two measures never share an axis: callers render one chart per measure.
 */

type Surface = "cream" | "navy";

const INK: Record<Surface, { series: string; muted: string; axis: string; tipBg: string; tipFg: string }> = {
  cream: { series: "#d94a3b", muted: "#14213d", axis: "rgb(20 33 61 / 0.55)", tipBg: "#14213d", tipFg: "#f4eded" },
  navy: { series: "#ff6b5b", muted: "rgb(244 237 237 / 0.22)", axis: "rgb(244 237 237 / 0.55)", tipBg: "#f4eded", tipFg: "#14213d" },
};

function ChartTooltip({ active, payload, label, surface, format }: TooltipContentProps<number, string> & { surface: Surface; format: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  const ink = INK[surface];
  return (
    <div className="rounded-full px-3 py-1.5 text-xs font-bold shadow-lg" style={{ background: ink.tipBg, color: ink.tipFg }}>
      {formatShortDay(String(label))} · <span className="tabular">{format(Number(payload[0].value))}</span>
    </div>
  );
}

function DataTable({ data, label, format }: { data: SeriesPoint[]; label: string; format: (v: number) => string }) {
  return (
    <table className="sr-only">
      <caption>{label}</caption>
      <thead>
        <tr>
          <th scope="col">Date</th>
          <th scope="col">Value</th>
        </tr>
      </thead>
      <tbody>
        {data.map((d) => (
          <tr key={d.date}>
            <td>{d.date}</td>
            <td>{format(d.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Smooth curve with a highlighted point and floating value tag ("Learning plan" in the reference). */
export function TrendChart({
  data,
  label,
  format,
  surface = "cream",
  height = 180,
}: {
  data: SeriesPoint[];
  label: string;
  format: (v: number) => string;
  surface?: Surface;
  height?: number;
}) {
  const ink = INK[surface];
  const gradientId = `trend-${surface}`;
  return (
    <figure aria-label={label}>
      <div style={{ height }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 8, bottom: 0, left: 8 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={ink.series} stopOpacity={0.28} />
                <stop offset="100%" stopColor={ink.series} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              tickFormatter={formatShortDay}
              tick={{ fill: ink.axis, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              minTickGap={28}
            />
            <YAxis hide domain={[0, "auto"]} />
            <Tooltip
              cursor={{ stroke: ink.axis, strokeDasharray: "3 4" }}
              content={(props) => <ChartTooltip {...(props as TooltipContentProps<number, string>)} surface={surface} format={format} />}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={ink.series}
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              activeDot={{ r: 6, fill: ink.series, stroke: surface === "cream" ? "#f4eded" : "#1d2d52", strokeWidth: 3 }}
              isAnimationActive
              animationDuration={700}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <DataTable data={data} label={label} format={format} />
    </figure>
  );
}

/** Rounded pill bars ("Progress" in the reference). The hovered (or latest) bar is Coral. */
export function PillBars({
  data,
  label,
  format,
  surface = "cream",
  height = 180,
}: {
  data: SeriesPoint[];
  label: string;
  format: (v: number) => string;
  surface?: Surface;
  height?: number;
}) {
  const ink = INK[surface];
  const [hover, setHover] = useState<number | null>(null);
  const highlight = hover ?? data.length - 1;
  return (
    <figure aria-label={label}>
      <div style={{ height }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 12, right: 4, bottom: 0, left: 4 }} barCategoryGap="28%" onMouseLeave={() => setHover(null)}>
            <XAxis
              dataKey="date"
              tickFormatter={formatShortDay}
              tick={{ fill: ink.axis, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              minTickGap={20}
            />
            <YAxis hide domain={[0, "auto"]} />
            <Tooltip
              cursor={false}
              content={(props) => <ChartTooltip {...(props as TooltipContentProps<number, string>)} surface={surface} format={format} />}
            />
            <Bar dataKey="value" radius={[999, 999, 999, 999]} minPointSize={6} onMouseEnter={(_, i) => setHover(i)} animationDuration={600}>
              {data.map((d, i) => (
                <Cell key={d.date} fill={i === highlight ? ink.series : ink.muted} fillOpacity={i === highlight ? 1 : surface === "cream" ? 0.85 : 1} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable data={data} label={label} format={format} />
    </figure>
  );
}

/** Keep the last `n` days so bars stay readable on phones. */
export function lastDays(data: SeriesPoint[] | undefined, n: number): SeriesPoint[] {
  return (data ?? []).slice(-n);
}
