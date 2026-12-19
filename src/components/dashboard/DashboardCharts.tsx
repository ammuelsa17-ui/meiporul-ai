"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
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

export function HistoricalTrendChart({
  data,
  metric,
  locale,
  metricLabel,
}: {
  data: readonly HistoricalTrendPoint[];
  metric: "cases" | "rate";
  locale: Locale;
  metricLabel: string;
}) {
  const chartData = data.map((pt) => ({
    year: String(pt.year),
    value:
      metric === "cases"
        ? pt.registeredCases
        : roundForPresentation(pt.ratePerLakh, 2),
    coverage: pt.isCompleteCoverage ? "Complete" : "Partial",
  }));

  return (
    <div className="h-64 w-full" role="img" aria-label={metricLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
          <XAxis
            dataKey="year"
            tick={{ fontSize: 12, fill: "var(--text-muted)" }}
          />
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
              metricLabel,
            ]}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="var(--chart-1)"
            strokeWidth={2.5}
            dot={{ r: 4, fill: "var(--chart-1)" }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface CategoryChartRow {
  categoryId: string;
  name: string;
  registeredCases: number | null;
}

function truncateGraphemes(text: string, maxGraphemes: number): string {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    const parts = Array.from(seg.segment(text), (s) => s.segment);
    return parts.length > maxGraphemes
      ? `${parts.slice(0, maxGraphemes - 2).join("")}…`
      : text;
  }
  const chars = Array.from(text);
  return chars.length > maxGraphemes
    ? `${chars.slice(0, maxGraphemes - 2).join("")}…`
    : text;
}

export function CategoryDistributionChart({
  data,
  locale,
  casesLabel,
  onSelectCategory,
}: {
  data: readonly CategoryChartRow[];
  locale: Locale;
  casesLabel: string;
  onSelectCategory?: (categoryId: string) => void;
}) {
  const chartData = data.map((d) => ({
    categoryId: d.categoryId,
    name: truncateGraphemes(d.name, locale === "ta" ? 20 : 18),
    fullName: d.name,
    cases: d.registeredCases ?? 0,
  }));

  return (
    <div className="h-72 w-full" role="img" aria-label={casesLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: "var(--text-muted)" }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={locale === "ta" ? 148 : 130}
            tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-default)",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(val) => [
              typeof val === "number"
                ? formatLocalizedNumber(val, locale, 0)
                : "Unavailable",
              casesLabel,
            ]}
          />
          <Bar
            dataKey="cases"
            fill="var(--chart-1)"
            radius={[0, 4, 4, 0]}
            className={onSelectCategory ? "cursor-pointer" : undefined}
            onClick={(entry) => {
              const id = (entry as unknown as { categoryId?: string })
                ?.categoryId;
              if (id && onSelectCategory) onSelectCategory(id);
            }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
