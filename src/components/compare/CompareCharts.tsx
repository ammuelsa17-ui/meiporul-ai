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

/**
 * Zero-dependency SVG slopegraph comparing District A & B rankings by
 * raw registered cases (left) vs population-adjusted rate per lakh (right).
 * Highlights crossing lines in amber when a ranking reversal occurs and
 * explicitly shows Unavailable when either count or population is missing.
 */
export function RankReversalSlopegraph({
  nameA,
  nameB,
  casesA,
  casesB,
  rateA,
  rateB,
  reversalDetected,
  locale,
}: {
  nameA: string;
  nameB: string;
  casesA: number | null;
  casesB: number | null;
  rateA: number | null;
  rateB: number | null;
  reversalDetected: boolean;
  locale: Locale;
}) {
  const isTa = locale === "ta";
  const canRankCases = casesA !== null && casesB !== null;
  const canRankRates = rateA !== null && rateB !== null;

  if (!canRankCases || !canRankRates) {
    return (
      <div
        role="status"
        className="rounded-[var(--radius-md)] border border-dashed border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-5 text-center text-xs text-[var(--status-warning-text)]"
      >
        {isTa
          ? "வரிசை தலைகீழாக மாறுவதை வரைய இயலாது: ஒன்று அல்லது அதற்கு மேற்பட்ட மாவட்டங்களுக்கு வழக்குகள் அல்லது மக்கள்தொகை தரவு இல்லை (பூஜ்ஜியமாகக் கருதப்படாது)."
          : "Ranking comparison unavailable: registered cases or population data is missing for one or both districts. Missing values are never treated as zero."}
      </div>
    );
  }

  const casesEqual = casesA === casesB;
  const ratesEqual = Math.abs(rateA - rateB) < 1e-6;

  // Determine vertical Y slots (top = Rank #1, bottom = Rank #2, middle = Tied)
  const yTop = 52;
  const yBottom = 128;
  const yMid = 90;

  const leftYA = casesEqual ? yMid : casesA > casesB ? yTop : yBottom;
  const leftYB = casesEqual ? yMid : casesB > casesA ? yTop : yBottom;
  const rightYA = ratesEqual ? yMid : rateA > rateB ? yTop : yBottom;
  const rightYB = ratesEqual ? yMid : rateB > rateA ? yTop : yBottom;

  const rankCasesA = casesEqual ? "=" : casesA > casesB ? "#1" : "#2";
  const rankCasesB = casesEqual ? "=" : casesB > casesA ? "#1" : "#2";
  const rankRateA = ratesEqual ? "=" : rateA > rateB ? "#1" : "#2";
  const rankRateB = ratesEqual ? "=" : rateB > rateA ? "#1" : "#2";

  const colorA = reversalDetected ? "var(--brand-amber)" : "var(--chart-1)";
  const colorB = reversalDetected ? "var(--chart-2)" : "var(--chart-3)";

  const shortName = (name: string) =>
    name.length > 20 ? `${name.slice(0, 18).trimEnd()}…` : name;
  const labelA = shortName(nameA);
  const labelB = shortName(nameB);

  const leftHeader = isTa ? "பதிவு வழக்குகள் (வரிசை)" : "Raw Registered Cases";
  const rightHeader = isTa ? "லட்சத்திற்கு விகிதம் (வரிசை)" : "Rate per Lakh Pop.";
  const ariaLabel = reversalDetected
    ? isTa
      ? `வரிசை தலைகீழ் மாற்றம் கண்டறியப்பட்டது: ${nameA} மற்றும் ${nameB}`
      : `Ranking reversal detected between ${nameA} and ${nameB}`
    : isTa
      ? `வரிசை ஒப்பீடு: ${nameA} மற்றும் ${nameB}`
      : `Ranking comparison between ${nameA} and ${nameB}`;

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 640 166"
          className="h-auto w-full"
          role="img"
          aria-label={ariaLabel}
        >
          {/* Column guide lines */}
          <line x1="190" y1="28" x2="190" y2="148" stroke="var(--border-default)" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="450" y1="28" x2="450" y2="148" stroke="var(--border-default)" strokeWidth="1" strokeDasharray="3 3" />

          {/* Column headers */}
          <text
            x="190"
            y="18"
            textAnchor="middle"
            fill="var(--text-muted)"
            fontSize="11"
            fontWeight="600"
          >
            {leftHeader}
          </text>
          <text
            x="450"
            y="18"
            textAnchor="middle"
            fill="var(--text-muted)"
            fontSize="11"
            fontWeight="600"
          >
            {rightHeader}
          </text>

          {/* Crossing / Parallel slope lines */}
          <line
            x1="190"
            y1={leftYA}
            x2="450"
            y2={rightYA}
            stroke={colorA}
            strokeWidth={reversalDetected ? "3.5" : "2.5"}
            strokeLinecap="round"
          />
          <line
            x1="190"
            y1={leftYB}
            x2="450"
            y2={rightYB}
            stroke={colorB}
            strokeWidth={reversalDetected ? "3.5" : "2.5"}
            strokeLinecap="round"
          />

          {/* Reversal intersection badge */}
          {reversalDetected && (
            <g transform="translate(320, 90)">
              <rect
                x={isTa ? "-58" : "-46"}
                y="-12"
                width={isTa ? "116" : "92"}
                height="24"
                rx="12"
                fill="var(--status-warning-bg)"
                stroke="var(--status-warning-border)"
                strokeWidth="1.25"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fill="var(--status-warning-text)"
                fontSize="10"
                fontWeight="700"
              >
                {isTa ? "வரிசை மாற்றம்" : "REVERSAL"}
              </text>
            </g>
          )}

          {/* Left nodes (Raw Cases) */}
          <circle cx="190" cy={leftYA} r="6" fill={colorA} stroke="var(--bg-surface)" strokeWidth="2" />
          <text x="176" y={leftYA - 4} textAnchor="end" fill="var(--text-primary)" fontSize="12" fontWeight="700">
            {rankCasesA} {labelA}
          </text>
          <text x="176" y={leftYA + 12} textAnchor="end" fill="var(--text-muted)" fontSize="11">
            {formatLocalizedNumber(casesA, locale, 0)}
          </text>

          <circle cx="190" cy={leftYB} r="6" fill={colorB} stroke="var(--bg-surface)" strokeWidth="2" />
          <text x="176" y={leftYB - 4} textAnchor="end" fill="var(--text-primary)" fontSize="12" fontWeight="700">
            {rankCasesB} {labelB}
          </text>
          <text x="176" y={leftYB + 12} textAnchor="end" fill="var(--text-muted)" fontSize="11">
            {formatLocalizedNumber(casesB, locale, 0)}
          </text>

          {/* Right nodes (Normalized Rate) */}
          <circle cx="450" cy={rightYA} r="6" fill={colorA} stroke="var(--bg-surface)" strokeWidth="2" />
          <text x="464" y={rightYA - 4} textAnchor="start" fill="var(--text-primary)" fontSize="12" fontWeight="700">
            {rankRateA} {labelA}
          </text>
          <text x="464" y={rightYA + 12} textAnchor="start" fill="var(--text-muted)" fontSize="11">
            {formatLocalizedNumber(roundForPresentation(rateA, 2), locale, 2)} / 1L
          </text>

          <circle cx="450" cy={rightYB} r="6" fill={colorB} stroke="var(--bg-surface)" strokeWidth="2" />
          <text x="464" y={rightYB - 4} textAnchor="start" fill="var(--text-primary)" fontSize="12" fontWeight="700">
            {rankRateB} {labelB}
          </text>
          <text x="464" y={rightYB + 12} textAnchor="start" fill="var(--text-muted)" fontSize="11">
            {formatLocalizedNumber(roundForPresentation(rateB, 2), locale, 2)} / 1L
          </text>
        </svg>
      </div>

      {/* Keyboard-accessible expandable tabular fallback (always available to screen readers too) */}
      <details className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 px-3 py-2 text-xs">
        <summary className="cursor-pointer font-semibold text-[var(--text-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]">
          {isTa ? "அட்டவணை வடிவில் காண்க" : "View accessible rank table"}
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">{ariaLabel}</caption>
            <thead>
              <tr className="border-b border-[var(--border-default)] text-[var(--text-muted)]">
                <th className="py-1.5 pr-3 font-semibold">{isTa ? "மாவட்டம்" : "District"}</th>
                <th className="py-1.5 pr-3 font-semibold">{leftHeader}</th>
                <th className="py-1.5 font-semibold">{rightHeader}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums text-[var(--text-primary)]">
              <tr className="border-b border-[var(--border-subtle)]">
                <td className="py-1.5 pr-3 font-medium">{nameA}</td>
                <td className="py-1.5 pr-3">{rankCasesA} ({formatLocalizedNumber(casesA, locale, 0)})</td>
                <td className="py-1.5">{rankRateA} ({formatLocalizedNumber(roundForPresentation(rateA, 2), locale, 2)})</td>
              </tr>
              <tr>
                <td className="py-1.5 pr-3 font-medium">{nameB}</td>
                <td className="py-1.5 pr-3">{rankCasesB} ({formatLocalizedNumber(casesB, locale, 0)})</td>
                <td className="py-1.5">{rankRateB} ({formatLocalizedNumber(roundForPresentation(rateB, 2), locale, 2)})</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
