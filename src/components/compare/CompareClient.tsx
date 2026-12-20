"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftRight, Bookmark, Check, Copy, RotateCcw, Scale } from "lucide-react";
import {
  ComparisonTrendChart,
  RankReversalSlopegraph,
  SideBySideBarChart,
} from "@/components/compare/CompareCharts";
import { EvidenceInspector } from "@/components/evidence/EvidenceInspector";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { WarningPanel } from "@/components/ui/DataDisplay";
import { ErrorState, SkeletonLoader } from "@/components/ui/States";
import { CURATED_SCENARIOS } from "@/data/test-fixtures";
import { roundForPresentation } from "@/lib/analytics/rates";
import type { HistoricalTrendPoint } from "@/lib/analytics/types";
import { compareDistricts } from "@/lib/comparison/compare-districts";
import type { DistrictComparisonResult } from "@/lib/comparison/types";
import {
  explainDistrictComparison,
  type DeterministicExplanation,
} from "@/lib/explanations/deterministic-explainer";
import { formatLocalizedNumber, type Dictionary } from "@/lib/i18n";
import type { CrimeCategory, District, Locale } from "@/types/domain";

export interface CompareInitialData {
  districts: District[];
  categories: CrimeCategory[];
  comparison: DistrictComparisonResult;
  explanation: DeterministicExplanation;
  trendA: HistoricalTrendPoint[];
  trendB: HistoricalTrendPoint[];
}

export function CompareClient({
  locale,
  dict,
  initial,
}: {
  locale: Locale;
  dict: Dictionary;
  initial: CompareInitialData;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [districtAId, setDistrictAId] = useState(
    () => searchParams.get("districtA") || initial.comparison.districtA.districtId
  );
  const [districtBId, setDistrictBId] = useState(
    () => searchParams.get("districtB") || initial.comparison.districtB.districtId
  );
  const [yearA, setYearA] = useState(() => {
    const y = Number(searchParams.get("year"));
    return y >= 2021 && y <= 2025 ? y : initial.comparison.districtA.year;
  });
  const [yearB, setYearB] = useState(() => {
    const y = Number(searchParams.get("yearB"));
    return y >= 2021 && y <= 2025 ? y : initial.comparison.districtB.year;
  });
  const [categoryId, setCategoryId] = useState(
    () => searchParams.get("category") || String(initial.comparison.districtA.categoryId)
  );
  const [metric, setMetric] = useState<"rate" | "cases">(() =>
    searchParams.get("metric") === "cases" ? "cases" : "rate"
  );

  const [comparison, setComparison] = useState(initial.comparison);
  const [explanation, setExplanation] = useState(initial.explanation);
  const [trendA, setTrendA] = useState(initial.trendA);
  const [trendB, setTrendB] = useState(initial.trendB);
  const [isFixtureMode, setIsFixtureMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "needs_auth">("idle");

  const isIdenticalComparison =
    !isFixtureMode && districtAId === districtBId && yearA === yearB;

  useEffect(() => {
    const qs = new URLSearchParams({
      districtA: districtAId,
      districtB: districtBId,
      year: String(yearA),
      yearB: String(yearB),
      category: categoryId,
      metric,
    });
    router.replace(`/${locale}/compare?${qs.toString()}`, { scroll: false });
  }, [districtAId, districtBId, yearA, yearB, categoryId, metric, locale, router]);

  useEffect(() => {
    if (isFixtureMode || isIdenticalComparison) return;
    if (
      districtAId === initial.comparison.districtA.districtId &&
      districtBId === initial.comparison.districtB.districtId &&
      yearA === initial.comparison.districtA.year &&
      yearB === initial.comparison.districtB.year &&
      categoryId === String(initial.comparison.districtA.categoryId)
    ) {
      return;
    }

    const controller = new AbortController();
    const qs = new URLSearchParams({
      districtA: districtAId,
      districtB: districtBId,
      year: String(yearA),
      yearB: String(yearB),
      category: categoryId,
      metric,
      locale,
    });

    async function loadComparison() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/v1/compare?${qs.toString()}`, {
          signal: controller.signal,
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json?.error?.message || "Comparison failed.");
        }
        setComparison(json.data.comparison);
        setExplanation(json.data.explanation);
        setTrendA(json.data.trends.districtA);
        setTrendB(json.data.trends.districtB);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setErrorMsg(
          err instanceof Error ? err.message : "Error loading comparison."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadComparison();

    return () => {
      controller.abort();
    };
  }, [
    districtAId,
    districtBId,
    yearA,
    yearB,
    categoryId,
    metric,
    locale,
    isFixtureMode,
    isIdenticalComparison,
    initial.comparison,
  ]);

  const handleSwap = () => {
    setIsFixtureMode(false);
    setDistrictAId(districtBId);
    setDistrictBId(districtAId);
  };

  const handleReset = () => {
    setIsFixtureMode(false);
    setDistrictAId(initial.comparison.districtA.districtId);
    setDistrictBId(initial.comparison.districtB.districtId);
    setYearA(2024);
    setYearB(2024);
    setCategoryId("ALL");
    setMetric("rate");
    setComparison(initial.comparison);
    setExplanation(initial.explanation);
    setTrendA(initial.trendA);
    setTrendB(initial.trendB);
  };

  const runFixtureScenario = (
    key: "reversal" | "equalRates" | "zeroCases" | "missingPop" | "mismatchedYears"
  ) => {
    setIsFixtureMode(true);
    setLoading(false);
    setErrorMsg(null);
    const base = {
      boundaryVersion: "curated-fixture-v1",
      datasetVersion: "curated-fixture-v1",
      categoryId: "ALL" as const,
      sourceRecordIds: ["curated-fixture"],
      isCompleteCoverage: true,
    };

    let cmp: DistrictComparisonResult;
    if (key === "reversal") {
      const f = CURATED_SCENARIOS.scenarioA_rankingReversal;
      cmp = compareDistricts({
        districtA: {
          ...base,
          districtId: "10000000-0000-4000-8000-000000000001",
          districtCode: f.districtA.districtCode,
          nameEn: "Fictional District A",
          nameTa: "கற்பனை மாவட்டம் A",
          year: 2024,
          registeredCases: f.districtA.registeredCases,
          population: f.districtA.population,
        },
        districtB: {
          ...base,
          districtId: "10000000-0000-4000-8000-000000000002",
          districtCode: f.districtB.districtCode,
          nameEn: "Fictional District B",
          nameTa: "கற்பனை மாவட்டம் B",
          year: 2024,
          registeredCases: f.districtB.registeredCases,
          population: f.districtB.population,
        },
      });
    } else if (key === "equalRates") {
      cmp = compareDistricts({
        districtA: {
          ...base,
          districtId: "10000000-0000-4000-8000-000000000001",
          districtCode: "FIX-EQ-A",
          nameEn: "Fictional District A (Equal Rate)",
          nameTa: "கற்பனை மாவட்டம் A (சம விகிதம்)",
          year: 2024,
          registeredCases: 300,
          population: 100_000,
        },
        districtB: {
          ...base,
          districtId: "10000000-0000-4000-8000-000000000002",
          districtCode: "FIX-EQ-B",
          nameEn: "Fictional District B (Equal Rate)",
          nameTa: "கற்பனை மாவட்டம் B (சம விகிதம்)",
          year: 2024,
          registeredCases: 600,
          population: 200_000,
        },
      });
    } else if (key === "zeroCases") {
      cmp = compareDistricts({
        districtA: {
          ...base,
          districtId: "10000000-0000-4000-8000-000000000001",
          districtCode: "FIX-ZERO",
          nameEn: "Fictional Zero-Case District",
          nameTa: "பூஜ்ஜிய வழக்கு மாவட்டம்",
          year: 2024,
          registeredCases: 0,
          population: 850_000,
        },
        districtB: {
          ...base,
          districtId: "10000000-0000-4000-8000-000000000002",
          districtCode: "FIX-POS",
          nameEn: "Fictional Baseline District",
          nameTa: "அடிப்படை மாவட்டம்",
          year: 2024,
          registeredCases: 425,
          population: 850_000,
        },
      });
    } else if (key === "missingPop") {
      cmp = compareDistricts({
        districtA: {
          ...base,
          districtId: "10000000-0000-4000-8000-000000000001",
          districtCode: "FIX-NOPOP",
          nameEn: "Fictional Missing-Pop District",
          nameTa: "மக்கள்தொகை இல்லாத மாவட்டம்",
          year: 2024,
          registeredCases: 450,
          population: null,
        },
        districtB: {
          ...base,
          districtId: "10000000-0000-4000-8000-000000000002",
          districtCode: "FIX-REF",
          nameEn: "Fictional Reference District",
          nameTa: "ஒப்பீட்டு மாவட்டம்",
          year: 2024,
          registeredCases: 500,
          population: 1_000_000,
        },
      });
    } else {
      cmp = compareDistricts({
        districtA: {
          ...base,
          districtId: "10000000-0000-4000-8000-000000000001",
          districtCode: "FIX-YR-23",
          nameEn: "Fictional District (2023)",
          nameTa: "மாவட்டம் (2023)",
          year: 2023,
          registeredCases: 1200,
          population: 1_000_000,
        },
        districtB: {
          ...base,
          districtId: "10000000-0000-4000-8000-000000000002",
          districtCode: "FIX-YR-24",
          nameEn: "Fictional District (2024)",
          nameTa: "மாவட்டம் (2024)",
          year: 2024,
          registeredCases: 1100,
          population: 1_000_000,
        },
      });
    }

    setComparison(cmp);
    setExplanation(explainDistrictComparison(locale, cmp));
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(
        `${explanation.summary}\n${explanation.disclaimer}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const handleSaveComparison = async () => {
    setSaveState("idle");
    const res = await fetch("/api/v1/workspace/comparisons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${nameA} vs ${nameB} (${comparison.districtA.year})`,
        districtAId: comparison.districtA.districtId,
        districtBId: comparison.districtB.districtId,
        yearA: comparison.districtA.year,
        yearB: comparison.districtB.year,
        categoryId: String(comparison.districtA.categoryId),
        metric,
        reversalDetected: comparison.reversal.reversalDetected,
        evidenceIds: comparison.evidence.map((e) => e.evidenceId),
      }),
    });
    if (res.status === 401) {
      setSaveState("needs_auth");
      return;
    }
    if (res.ok) setSaveState("saved");
  };

  const nameA =
    locale === "ta" ? comparison.districtA.nameTa : comparison.districtA.nameEn;
  const nameB =
    locale === "ta" ? comparison.districtB.nameTa : comparison.districtB.nameEn;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dict.compare.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {dict.compare.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="amber">{comparison.datasetVersion}</Badge>
          <Link
            href={`/${locale}/reports?scope=district_comparison&year=${comparison.districtA.year}&districtA=${comparison.districtA.districtId}&districtB=${comparison.districtB.districtId}`}
            className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
          >
            <span>{dict.reportsPage.title}</span>
          </Link>
          <Link
            href={`/${locale}/insights?district=${comparison.districtA.districtId}&year=${comparison.districtA.year}&q=${encodeURIComponent(locale === "ta" ? `${comparison.districtA.nameTa} மற்றும் ${comparison.districtB.nameTa} ${comparison.districtA.year} ஒப்பீட்டை விளக்குக` : `Compare ${comparison.districtA.nameEn} and ${comparison.districtB.nameEn} for ${comparison.districtA.year}`)}`}
            className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
          >
            <span>{dict.nav.items.insights}</span>
          </Link>
          <Link
            href={`/${locale}/validate?subject=${comparison.districtA.districtId}&comparison=${comparison.districtB.districtId}&year=${comparison.districtA.year}`}
            className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
          >
            <Scale className="h-3.5 w-3.5 text-[var(--action-primary)]" aria-hidden="true" />
            <span>{dict.compare.openInValidator}</span>
          </Link>
        </div>
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label htmlFor="cmp-dist-a" className="block text-xs font-medium text-[var(--text-muted)]">
              {dict.compare.districtALabel}
            </label>
            <select
              id="cmp-dist-a"
              value={districtAId}
              onChange={(e) => {
                setIsFixtureMode(false);
                setDistrictAId(e.target.value);
              }}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
            >
              {initial.districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {locale === "ta" ? d.nameTa : d.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cmp-dist-b" className="block text-xs font-medium text-[var(--text-muted)]">
              {dict.compare.districtBLabel}
            </label>
            <select
              id="cmp-dist-b"
              value={districtBId}
              onChange={(e) => {
                setIsFixtureMode(false);
                setDistrictBId(e.target.value);
              }}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
            >
              {initial.districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {locale === "ta" ? d.nameTa : d.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cmp-year-a" className="block text-xs font-medium text-[var(--text-muted)]">
              {dict.compare.yearALabel}
            </label>
            <select
              id="cmp-year-a"
              value={yearA}
              onChange={(e) => {
                setIsFixtureMode(false);
                const y = Number(e.target.value);
                setYearA(y);
                setYearB(y);
              }}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
            >
              {[2021, 2022, 2023, 2024, 2025].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cmp-category" className="block text-xs font-medium text-[var(--text-muted)]">
              {dict.dashboard.filterCategory}
            </label>
            <select
              id="cmp-category"
              value={categoryId}
              onChange={(e) => {
                setIsFixtureMode(false);
                setCategoryId(e.target.value);
              }}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
            >
              <option value="ALL">{dict.dashboard.filterAllCategories}</option>
              {initial.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "ta" ? c.nameTa : c.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cmp-metric" className="block text-xs font-medium text-[var(--text-muted)]">
              {dict.dashboard.filterMetric}
            </label>
            <select
              id="cmp-metric"
              value={metric}
              onChange={(e) => setMetric(e.target.value as "rate" | "cases")}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
            >
              <option value="rate">{dict.dashboard.metricRate}</option>
              <option value="cases">{dict.dashboard.metricCases}</option>
            </select>
          </div>

          <div className="flex items-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSwap}
              aria-label={dict.compare.swapDistricts}
              className="h-9 flex-1"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{dict.compare.swapDistricts}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              aria-label={dict.compare.resetFilters}
              className="h-9 px-2.5"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Educational Demonstration Scenarios */}
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-sm">{dict.compare.scenariosTitle}</CardTitle>
          <CardDescription className="text-xs">{dict.compare.scenariosSubtitle}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 py-3">
          <Button variant="outline" size="sm" onClick={() => runFixtureScenario("reversal")}>
            Scenario A: Ranking Reversal
          </Button>
          <Button variant="outline" size="sm" onClick={() => runFixtureScenario("equalRates")}>
            Equal Normalized Rates
          </Button>
          <Button variant="outline" size="sm" onClick={() => runFixtureScenario("zeroCases")}>
            Zero Registered Cases
          </Button>
          <Button variant="outline" size="sm" onClick={() => runFixtureScenario("missingPop")}>
            Missing Population
          </Button>
          <Button variant="outline" size="sm" onClick={() => runFixtureScenario("mismatchedYears")}>
            Incompatible Years
          </Button>
        </CardContent>
      </Card>

      {isIdenticalComparison && (
        <WarningPanel
          severity="warning"
          title={dict.compare.title}
          message={dict.compare.identicalWarning}
        />
      )}

      {errorMsg && <ErrorState title="Comparison Error" description={errorMsg} />}

      {loading ? (
        <SkeletonLoader className="h-64 w-full" />
      ) : (
        <>
          {/* Side-by-Side Cards */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {[comparison.districtA, comparison.districtB].map((snap, idx) => (
              <Card key={`${snap.districtId}-${idx}`}>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle>{locale === "ta" ? snap.nameTa : snap.nameEn}</CardTitle>
                    <CardDescription>
                      {snap.districtCode} • {snap.year} • {snap.datasetVersion}
                    </CardDescription>
                  </div>
                  <Badge variant={snap.isCompleteCoverage ? "teal" : "amber"}>
                    {snap.isCompleteCoverage ? "Complete" : "Partial"}
                  </Badge>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                  <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3">
                    <div className="text-xs text-[var(--text-muted)]">{dict.explorer.casesLabel}</div>
                    <div className="tabular-nums text-lg font-bold">
                      {formatLocalizedNumber(snap.registeredCases, locale, 0)}
                    </div>
                  </div>
                  <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3">
                    <div className="text-xs text-[var(--text-muted)]">{dict.explorer.populationLabel}</div>
                    <div className="tabular-nums text-sm font-semibold">
                      {formatLocalizedNumber(snap.population, locale, 0)}
                    </div>
                  </div>
                  <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3">
                    <div className="text-xs text-[var(--text-muted)]">{dict.explorer.rateLabel}</div>
                    <div className="tabular-nums text-lg font-bold">
                      {formatLocalizedNumber(roundForPresentation(snap.ratePerLakh, 2), locale, 2)}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Reversal / Explanation Banner */}
          <div className="space-y-3">
            <WarningPanel
              severity={comparison.reversal.reversalDetected || !comparison.validForComparison ? "warning" : "info"}
              title={
                comparison.reversal.reversalDetected
                  ? dict.compare.reversalTitle
                  : dict.compare.noReversalTitle
              }
              message={`${explanation.summary} ${explanation.disclaimer}`}
            />

            {/* Rank-Reversal Slopegraph (Phase 12A Roadmap Feature 1) */}
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm">
                  {locale === "ta"
                    ? "வரிசை தலைகீழ் மாற்றக் காட்சிப்படுத்தல்"
                    : "Raw Count vs. Population-Adjusted Rank Slopegraph"}
                </CardTitle>
                <CardDescription className="text-xs">
                  {locale === "ta"
                    ? "மொத்த வழக்குகளின் வரிசை (இடது) மற்றும் ஒரு லட்சத்திற்கான விகிதத்தின் வரிசை (வலது). கோடுகள் குறுக்கிட்டால் மக்கள்தொகை காரணமாக வரிசை மாறியுள்ளது."
                    : "Links rank by raw registered cases (left) to rank by rate per lakh population (right). Crossing lines show a population-driven ranking reversal."}
                </CardDescription>
              </CardHeader>
              <CardContent className="py-3">
                <RankReversalSlopegraph
                  nameA={nameA}
                  nameB={nameB}
                  casesA={comparison.districtA.registeredCases}
                  casesB={comparison.districtB.registeredCases}
                  rateA={comparison.districtA.ratePerLakh}
                  rateB={comparison.districtB.ratePerLakh}
                  reversalDetected={comparison.reversal.reversalDetected}
                  locale={locale}
                />
              </CardContent>
            </Card>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {!isFixtureMode && (
                <Button variant="outline" size="sm" onClick={() => void handleSaveComparison()}>
                  <Bookmark className="h-3.5 w-3.5 text-[var(--action-primary)]" aria-hidden="true" />
                  <span>
                    {saveState === "saved"
                      ? dict.workspace.savedBadge
                      : dict.workspace.saveComparisonBtn}
                  </span>
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={handleCopySummary}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? dict.compare.copied : dict.compare.copySummary}</span>
              </Button>
            </div>
            {saveState === "needs_auth" && (
              <WarningPanel
                severity="info"
                title={dict.demoAuth.signInPromptTitle}
                message={`${dict.demoAuth.signInPromptBody} (${dict.demoAuth.goToDemoAuth}: /${locale}/demo)`}
              />
            )}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{dict.compare.sideBySideChartTitle}</CardTitle>
              </CardHeader>
              <CardContent>
                <SideBySideBarChart
                  nameA={nameA}
                  nameB={nameB}
                  casesA={comparison.districtA.registeredCases}
                  casesB={comparison.districtB.registeredCases}
                  rateA={comparison.districtA.ratePerLakh}
                  rateB={comparison.districtB.ratePerLakh}
                  metric={metric}
                  locale={locale}
                  label={metric === "cases" ? dict.dashboard.metricCases : dict.dashboard.metricRate}
                />
              </CardContent>
            </Card>

            {!isFixtureMode && (
              <Card>
                <CardHeader>
                  <CardTitle>{dict.compare.historicalTrendTitle}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ComparisonTrendChart
                    nameA={nameA}
                    nameB={nameB}
                    trendA={trendA}
                    trendB={trendB}
                    metric={metric}
                    locale={locale}
                  />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Calculation Inspector */}
          <Card>
            <CardHeader>
              <CardTitle>{dict.compare.calcInspectorTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="text-[var(--text-muted)]">{dict.compare.rawDiffLabel}: </span>
                  <span className="tabular-nums font-semibold">
                    {formatLocalizedNumber(comparison.rawCountDifference, locale, 0)} (
                    {formatLocalizedNumber(roundForPresentation(comparison.rawCountPercentDifference, 2), locale, 2)}%)
                  </span>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">{dict.compare.rateDiffLabel}: </span>
                  <span className="tabular-nums font-semibold">
                    {formatLocalizedNumber(roundForPresentation(comparison.rateDifference, 2), locale, 2)} (
                    {formatLocalizedNumber(roundForPresentation(comparison.ratePercentDifference, 2), locale, 2)}%)
                  </span>
                </div>
              </div>
              <p className="break-all font-mono text-[var(--text-muted)]">
                Unrounded rates: A={String(comparison.districtA.ratePerLakh)} | B={String(comparison.districtB.ratePerLakh)} | Reversal={comparison.reversal.reasonCode}
              </p>
            </CardContent>
          </Card>

          {comparison.evidence[0] && (
            <EvidenceInspector evidence={comparison.evidence[0]} dict={dict} />
          )}
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {saveState === "saved"
              ? `Status: ${dict.workspace.savedBadge}`
              : copied
                ? `Status: ${dict.compare.copied}`
                : ""}
          </div>
        </>
      )}
    </div>
  );
}
