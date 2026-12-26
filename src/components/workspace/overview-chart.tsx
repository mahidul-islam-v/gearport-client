"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { countLabel, monthLabel } from "@/features/dashboard/overview";
import { bdt } from "@/features/marketplace/equipment";

const compactNumber = new Intl.NumberFormat("en-GB", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function OverviewChart({
  title,
  unit,
  points,
}: {
  title: string;
  unit: "BDT" | "Bookings";
  points: { month: string; value: number }[];
}) {
  const format = unit === "BDT" ? bdt : countLabel;
  const period = points.length
    ? `${monthLabel(points[0].month, "year")} to ${monthLabel(points[points.length - 1].month, "year")}`
    : "";
  const data = points.map(({ month, value }) => ({
    month: monthLabel(month, "short"),
    period: monthLabel(month, "year"),
    value,
  }));

  return (
    <section className="dashboard-panel overview-chart" aria-label={title}>
      <h2>{title}</h2>
      <p className="overview-context">
        {unit} · {period} · Dhaka time
      </p>
      <div className="overview-chart-plot" aria-hidden="true">
        <ResponsiveContainer
          width="100%"
          height={232}
          initialDimension={{ width: 320, height: 232 }}
        >
          <BarChart
            accessibilityLayer={false}
            data={data}
            margin={{ top: 20, right: 8, bottom: 0, left: 0 }}
          >
            <CartesianGrid stroke="var(--rule)" vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              interval={0}
            />
            <YAxis
              width={37}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted)", fontSize: 11 }}
              allowDecimals={false}
              domain={[0, (maximum: number) => Math.max(1, maximum)]}
              tickFormatter={(value: number) => compactNumber.format(value)}
            />
            <Tooltip
              animationDuration={0}
              cursor={{ fill: "var(--canvas)" }}
              formatter={(value) => [
                format(Number(value)),
                unit === "BDT" ? "Earnings" : unit,
              ]}
              labelFormatter={(_, entries) => entries[0]?.payload.period ?? ""}
              contentStyle={{
                background: "var(--surface)",
                borderColor: "var(--rule)",
                color: "var(--text)",
              }}
              itemStyle={{ color: "var(--text)" }}
            />
            <Bar
              dataKey="value"
              maxBarSize={52}
              fill="var(--overview-bar)"
              radius={[5, 5, 0, 0]}
              isAnimationActive={false}
            >
              {unit === "Bookings" ? (
                <LabelList
                  dataKey="value"
                  position="top"
                  className="overview-chart-count"
                  fill="var(--text)"
                  fontSize={11}
                  formatter={(value) => countLabel(Number(value))}
                />
              ) : null}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="overview-chart-values">
        <summary>Show exact values</summary>
        <table>
          <caption className="sr-only">
            {title}, {period}
          </caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">{unit === "BDT" ? "Earnings (BDT)" : unit}</th>
            </tr>
          </thead>
          <tbody>
            {points.map(({ month, value }) => (
              <tr key={month}>
                <th scope="row">{monthLabel(month, "year")}</th>
                <td>{format(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
