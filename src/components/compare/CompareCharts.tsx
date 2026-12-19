"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HistoricalTrendPoint } from "@/lib/analytics/types";
import { roundForPresentation } from "@/lib/analytics/rates";
import { formatLocalizedNumber } from "@/lib/i18n";
import type { Locale } from "@/types/domain";

export function SideBySideBarChart({
  nameA,
  nameB,
  casesA,
  casesB,
  rateA,
  rateB,
  metric,
  locale,
  label,
}: {
  nameA: string;
  nameB: string;
  casesA: number | null;
  casesB: number | null;
  rateA: number | null;
  rateB: number | null;
  metric: "rate" | "cases";
  locale: Locale;
  label: string;
}) {
  const data = [
    {
      name: nameA,
      value:
        metric === "cases" ? casesA : roundForPresentation(rateA, 2),
    },
    {
      name: nameB,
      value:
        metric === "cases" ? casesB : roundForPresentation(rateB, 2),
    },
  ];

  return (
    <div className="h-56 w-full" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--text-secondary)" }} />
          <YAxis tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-default)",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(val) => [
              typeof val === "number"
                ? formatLocalizedNumber(val, locale, metric === "cases" ? 0 : 2)
                : "Unavailable",
              label,
            ]}
          />
          <Bar dataKey="value" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ComparisonTrendChart({
  nameA,
  nameB,
  trendA,
  trendB,
  metric,
  locale,
}: {
  nameA: string;
  nameB: string;
  trendA: readonly HistoricalTrendPoint[];
  trendB: readonly HistoricalTrendPoint[];
  metric: "rate" | "cases";
  locale: Locale;
}) {
  const byYearB = new Map(trendB.map((t) => [t.year, t]));
  const data = trendA.map((a) => {
    const b = byYearB.get(a.year);
    return {
      year: String(a.year),
      [nameA]:
        metric === "cases"
          ? a.registeredCases
          : roundForPresentation(a.ratePerLakh, 2),
      [nameB]: b
        ? metric === "cases"
          ? b.registeredCases
          : roundForPresentation(b.ratePerLakh, 2)
        : null,
    };
  });

  return (
    <div className="h-64 w-full" role="img" aria-label={`${nameA} vs ${nameB}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
          <XAxis dataKey="year" tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
          <YAxis tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-default)",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(val) =>
              typeof val === "number"
                ? formatLocalizedNumber(val, locale, metric === "cases" ? 0 : 2)
                : "Unavailable"
            }
          />
          <Legend />
          <Line
            type="monotone"
            dataKey={nameA}
            stroke="var(--chart-1)"
            strokeWidth={2.5}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey={nameB}
            stroke="var(--chart-3)"
            strokeWidth={2.5}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
