"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Search } from "lucide-react";
import {
  CategoryDistributionChart,
  HistoricalTrendChart,
} from "@/components/dashboard/DashboardCharts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import {
  EvidenceCard,
  MetricCard,
  WarningPanel,
} from "@/components/ui/DataDisplay";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorState, SkeletonLoader } from "@/components/ui/States";
import type {
  CategoryAggregationItem,
  HistoricalTrendPoint,
} from "@/lib/analytics/types";
import { roundForPresentation } from "@/lib/analytics/rates";
import type { EvidenceRecord } from "@/lib/evidence/evidence-types";
import {
  explainCrimeRate,
  explainHistoricalChange,
} from "@/lib/explanations/deterministic-explainer";
import { formatLocalizedNumber, type Dictionary } from "@/lib/i18n";
import type { CrimeCategory, District, Locale } from "@/types/domain";

export interface DistrictMetricFeature {
  districtId: string;
  districtCode: string;
  nameEn: string;
  nameTa: string;
  registeredCases: number | null;
  population: number | null;
  ratePerLakh: number | null;
  isComplete: boolean;
}

export interface DashboardInitialData {
  datasetVersion: string;
  districts: District[];
  categories: CrimeCategory[];
  year: number;
  categoryId: string;
  districtId: string;
  totalCases: number;
  applicablePopulation: number;
  ratePerLakh: number | null;
  includedDistricts: number;
  expectedDistricts: number;
  categoryBreakdown: CategoryAggregationItem[];
  trends: HistoricalTrendPoint[];
  features: DistrictMetricFeature[];
  evidence: EvidenceRecord;
}

export function DashboardClient({
  locale,
  dict,
  initial,
}: {
  locale: Locale;
  dict: Dictionary;
  initial: DashboardInitialData;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [year, setYear] = useState<number>(() => {
    const p = Number(searchParams.get("year"));
    return p >= 2021 && p <= 2025 ? p : initial.year;
  });
  const [districtId, setDistrictId] = useState<string>(
    () => searchParams.get("district") || initial.districtId
  );
  const [categoryId, setCategoryId] = useState<string>(
    () => searchParams.get("category") || initial.categoryId
  );
  const [metric, setMetric] = useState<"rate" | "cases">(() =>
    searchParams.get("metric") === "cases" ? "cases" : "rate"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"rate" | "cases" | "name">("rate");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");
  const [showTrendTable, setShowTrendTable] = useState(false);

  const [data, setData] = useState<DashboardInitialData>(initial);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const catalogRef = useRef({
    districts: initial.districts,
    categories: initial.categories,
  });
  const loadedKeyRef = useRef<string>(
    `${locale}|${initial.year}|${initial.categoryId}|${initial.districtId}`
  );
  const currentSearchString = searchParams.toString();

  // Sync URL query parameters without full reload or redundant identical updates
  useEffect(() => {
    const params = new URLSearchParams();
    params.set("year", String(year));
    if (districtId !== "ALL") params.set("district", districtId);
    if (categoryId !== "ALL") params.set("category", categoryId);
    params.set("metric", metric);
    const nextQs = params.toString();
    if (nextQs === currentSearchString) return;
    router.replace(`/${locale}/dashboard?${nextQs}`, {
      scroll: false,
    });
  }, [year, districtId, categoryId, metric, locale, router, currentSearchString]);

  // Fetch updated deterministic metrics from /api/v1/* only when filter key changes
  useEffect(() => {
    const requestKey = `${locale}|${year}|${categoryId}|${districtId}`;
    if (retryToken === 0 && loadedKeyRef.current === requestKey) return;

    const controller = new AbortController();
    const { signal } = controller;

    async function refresh() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const overviewQs = new URLSearchParams({
          year: String(year),
          categoryId,
          locale,
        });
        const trendsQs = new URLSearchParams({
          categoryId,
          ...(districtId !== "ALL" ? { districtId } : {}),
        });

        const [ovRes, trRes, mapRes] = await Promise.all([
          fetch(`/api/v1/overview?${overviewQs.toString()}`, { signal }),
          fetch(`/api/v1/trends?${trendsQs.toString()}`, { signal }),
          fetch(`/api/v1/map?${overviewQs.toString()}`, { signal }),
        ]);

        if (!ovRes.ok || !trRes.ok || !mapRes.ok) {
          throw new Error("Failed to load updated statistics from API.");
        }

        const [ovJson, trJson, mapJson] = await Promise.all([
          ovRes.json(),
          trRes.json(),
          mapRes.json(),
        ]);

        if (signal.aborted) return;

        const ov = ovJson.data.overview;
        const catBreakdown = ovJson.data.categoryBreakdown;
        const features: DistrictMetricFeature[] = mapJson.data.features;
        const selectedDist =
          districtId !== "ALL"
            ? features.find((f) => f.districtId === districtId)
            : null;

        loadedKeyRef.current = requestKey;
        setData({
          datasetVersion: ov.datasetVersion,
          districts: catalogRef.current.districts,
          categories: catalogRef.current.categories,
          year,
          categoryId,
          districtId,
          totalCases: selectedDist
            ? selectedDist.registeredCases ?? 0
            : ov.statewide.totalRegisteredCases,
          applicablePopulation: selectedDist
            ? selectedDist.population ?? 0
            : ov.statewide.totalApplicablePopulation,
          ratePerLakh: selectedDist
            ? selectedDist.ratePerLakh
            : ov.statewide.ratePerLakh,
          includedDistricts: selectedDist
            ? selectedDist.isComplete
              ? 1
              : 0
            : ov.statewide.includedDistrictIds.length,
          expectedDistricts: selectedDist
            ? 1
            : ov.statewide.expectedDistrictCount,
          categoryBreakdown: catBreakdown,
          trends: trJson.data.trend,
          features,
          evidence: ov.evidence,
        });
      } catch (err) {
        if (signal.aborted || (err instanceof DOMException && err.name === "AbortError")) {
          return;
        }
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load dashboard data."
        );
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }

    refresh();
    return () => {
      controller.abort();
    };
  }, [year, categoryId, districtId, locale, retryToken]);

  const handleReset = () => {
    setYear(2024);
    setDistrictId("ALL");
    setCategoryId("ALL");
    setMetric("rate");
    setSearchQuery("");
  };

  const currentYearTrend = useMemo(
    () => data.trends.find((t) => t.year === year),
    [data.trends, year]
  );

  const yoyValue =
    metric === "cases"
      ? currentYearTrend?.casesYoYPercent ?? null
      : currentYearTrend?.rateYoYPercent ?? null;

  const completenessPct =
    data.expectedDistricts > 0
      ? (data.includedDistricts / data.expectedDistricts) * 100
      : 0;

  const filteredDistricts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = data.features.filter((f) => {
      if (!q) return true;
      return (
        f.nameEn.toLowerCase().includes(q) ||
        f.nameTa.toLowerCase().includes(q) ||
        f.districtCode.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name") {
        const na = locale === "ta" ? a.nameTa : a.nameEn;
        const nb = locale === "ta" ? b.nameTa : b.nameEn;
        return sortDir === "asc"
          ? na.localeCompare(nb)
          : nb.localeCompare(na);
      }
      const va = sortBy === "cases" ? a.registeredCases : a.ratePerLakh;
      const vb = sortBy === "cases" ? b.registeredCases : b.ratePerLakh;
      if (va === null && vb === null) return 0;
      if (va === null) return 1;
      if (vb === null) return -1;
      return sortDir === "desc" ? vb - va : va - vb;
    });
  }, [data.features, searchQuery, sortBy, sortDir, locale]);

  const categoryChartData = useMemo(() => {
    const catMap = new Map(data.categories.map((c) => [c.id, c]));
    return data.categoryBreakdown.map((item) => {
      const cat = catMap.get(item.categoryId);
      return {
        categoryId: item.categoryId,
        name:
          locale === "ta"
            ? cat?.nameTa ?? item.categoryId
            : cat?.nameEn ?? item.categoryId,
        registeredCases: item.registeredCases,
      };
    });
  }, [data.categoryBreakdown, data.categories, locale]);

  const selectedDistrictObj =
    districtId !== "ALL"
      ? data.districts.find((d) => d.id === districtId)
      : null;

  const insight = useMemo(() => {
    if (selectedDistrictObj) {
      return explainCrimeRate({
        locale,
        districtName:
          locale === "ta"
            ? selectedDistrictObj.nameTa
            : selectedDistrictObj.nameEn,
        registeredCases: data.totalCases,
        population: data.applicablePopulation || null,
        ratePerLakh: data.ratePerLakh,
      });
    }
    const first = data.trends[0];
    const last = data.trends[data.trends.length - 1];
    return explainHistoricalChange({
      locale,
      fromYear: first?.year ?? 2021,
      toYear: last?.year ?? 2025,
      casesFrom: first?.registeredCases ?? null,
      casesTo: last?.registeredCases ?? null,
      rateFrom: first?.ratePerLakh ?? null,
      rateTo: last?.ratePerLakh ?? null,
    });
  }, [selectedDistrictObj, locale, data]);

  const columns: ColumnDef<DistrictMetricFeature>[] = [
    {
      key: "name",
      header: dict.shell.tableHeaders.district,
      render: (r) => (
        <span className="font-medium">
          {locale === "ta" ? r.nameTa : r.nameEn}
        </span>
      ),
    },
    {
      key: "cases",
      header: dict.shell.tableHeaders.cases,
      align: "right",
      render: (r) => formatLocalizedNumber(r.registeredCases, locale, 0),
    },
    {
      key: "population",
      header: dict.shell.tableHeaders.population,
      align: "right",
      render: (r) => formatLocalizedNumber(r.population, locale, 0),
    },
    {
      key: "rate",
      header: dict.shell.tableHeaders.rate,
      align: "right",
      render: (r) =>
        formatLocalizedNumber(roundForPresentation(r.ratePerLakh, 2), locale, 2),
    },
    {
      key: "coverage",
      header: dict.shell.tableHeaders.coverage,
      render: (r) => (
        <div className="flex items-center gap-2">
          <Badge variant={r.isComplete ? "teal" : "amber"}>
            {r.isComplete ? "Complete" : "Partial"}
          </Badge>
          <Link
            href={`/${locale}/compare?districtA=${r.districtId}&year=${year}&category=${categoryId}`}
            className="text-xs font-medium text-[var(--action-primary)] hover:underline"
          >
            {dict.compare.title}
          </Link>
        </div>
      ),
    },
  ];

  const missingPopCount = data.features.filter((f) => f.population === null).length;
  const missingCrimeCount = data.features.filter((f) => !f.isComplete).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dict.dashboard.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {dict.dashboard.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="amber">{data.datasetVersion}</Badge>
          <Link
            href={`/${locale}/reports?scope=statewide_overview&year=${year}&category=${categoryId}`}
            className="text-xs font-semibold text-[var(--action-primary)] hover:underline"
          >
            {dict.reportsPage.title}
          </Link>
          <Link
            href={`/${locale}/insights?year=${year}${districtId !== "ALL" ? `&district=${districtId}` : ""}&q=${encodeURIComponent(locale === "ta" ? `${year} புள்ளிவிவரங்களை விளக்குக` : `Explain statistics for ${year}`)}`}
            className="text-xs font-semibold text-[var(--action-primary)] hover:underline"
          >
            {dict.nav.items.insights}
          </Link>
          <Link
            href={`/${locale}/methodology`}
            className="text-xs font-semibold text-[var(--action-primary)] hover:underline"
          >
            {dict.common.readMethodology}
          </Link>
        </div>
      </div>

      {/* Global Filter Bar */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="dash-district"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              {dict.dashboard.filterDistrict}
            </label>
            <select
              id="dash-district"
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
            >
              <option value="ALL">{dict.dashboard.filterAllDistricts}</option>
              {data.districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {locale === "ta" ? d.nameTa : d.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="dash-year"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              {dict.dashboard.filterYear}
            </label>
            <select
              id="dash-year"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
            >
              {[2021, 2022, 2023, 2024, 2025].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="dash-category"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              {dict.dashboard.filterCategory}
            </label>
            <select
              id="dash-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
            >
              <option value="ALL">{dict.dashboard.filterAllCategories}</option>
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "ta" ? c.nameTa : c.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="dash-metric"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              {dict.dashboard.filterMetric}
            </label>
            <select
              id="dash-metric"
              value={metric}
              onChange={(e) => setMetric(e.target.value as "rate" | "cases")}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
            >
              <option value="rate">{dict.dashboard.metricRate}</option>
              <option value="cases">{dict.dashboard.metricCases}</option>
            </select>
          </div>

          <div className="flex items-end">
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="h-9 w-full"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.dashboard.resetFilters}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {errorMsg && (
        <div className="space-y-2">
          <ErrorState title="Dashboard Error" description={errorMsg} />
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRetryToken((prev) => prev + 1)}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </div>
        </div>
      )}

      {/* KPIs */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonLoader key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            label={dict.dashboard.kpiTotalCases}
            value={formatLocalizedNumber(data.totalCases, locale, 0)}
            badge={String(year)}
          />
          <MetricCard
            label={dict.dashboard.kpiRatePerLakh}
            value={formatLocalizedNumber(
              roundForPresentation(data.ratePerLakh, 2),
              locale,
              2
            )}
            unit={dict.landing.perLakhUnit}
          />
          <MetricCard
            label={dict.dashboard.kpiCoverage}
            value={`${data.includedDistricts}/${data.expectedDistricts}`}
          />
          <MetricCard
            label={dict.dashboard.kpiYoY}
            value={
              yoyValue === null
                ? dict.common.unavailable
                : `${yoyValue > 0 ? "+" : ""}${formatLocalizedNumber(roundForPresentation(yoyValue, 2), locale, 2)}%`
            }
          />
          <MetricCard
            label={dict.dashboard.kpiCompleteness}
            value={`${formatLocalizedNumber(roundForPresentation(completenessPct, 1), locale, 1)}%`}
          />
          <MetricCard
            label={dict.dashboard.kpiPopulation}
            value={formatLocalizedNumber(
              data.applicablePopulation || null,
              locale,
              0
            )}
          />
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>{dict.dashboard.trendsTitle}</CardTitle>
              <CardDescription>{dict.dashboard.trendsSubtitle}</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowTrendTable((v) => !v)}
            >
              {showTrendTable ? "Chart" : "Table"}
            </Button>
          </CardHeader>
          <CardContent>
            {showTrendTable ? (
              <DataTable
                caption={dict.dashboard.trendsTitle}
                rowKey={(r) => String(r.year)}
                rows={data.trends}
                columns={[
                  { key: "year", header: "Year", render: (r) => r.year },
                  {
                    key: "cases",
                    header: dict.dashboard.metricCases,
                    align: "right",
                    render: (r) =>
                      formatLocalizedNumber(r.registeredCases, locale, 0),
                  },
                  {
                    key: "rate",
                    header: dict.dashboard.metricRate,
                    align: "right",
                    render: (r) =>
                      formatLocalizedNumber(
                        roundForPresentation(r.ratePerLakh, 2),
                        locale,
                        2
                      ),
                  },
                ]}
              />
            ) : (
              <HistoricalTrendChart
                data={data.trends}
                metric={metric}
                locale={locale}
                metricLabel={
                  metric === "cases"
                    ? dict.dashboard.metricCases
                    : dict.dashboard.metricRate
                }
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{dict.dashboard.categoriesTitle}</CardTitle>
            <CardDescription>{dict.dashboard.categoriesSubtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryDistributionChart
              data={categoryChartData}
              locale={locale}
              casesLabel={dict.dashboard.metricCases}
              onSelectCategory={(catId) => setCategoryId(catId)}
            />
          </CardContent>
        </Card>
      </div>

      {/* Insight + Data Quality */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WarningPanel
          severity="info"
          title={dict.dashboard.insightTitle}
          message={`${insight.summary} ${insight.disclaimer}`}
        />

        <Card>
          <CardHeader>
            <CardTitle>{dict.dashboard.dataQualityTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  {dict.dashboard.expectedRecords}
                </dt>
                <dd className="tabular-nums font-bold">
                  {data.expectedDistricts}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  {dict.dashboard.availableRecords}
                </dt>
                <dd className="tabular-nums font-bold">
                  {data.includedDistricts}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  {dict.dashboard.missingRecords}
                </dt>
                <dd className="tabular-nums font-bold">{missingCrimeCount}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">
                  {dict.dashboard.missingPopulations}
                </dt>
                <dd className="tabular-nums font-bold">{missingPopCount}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      {/* District Table */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{dict.dashboard.rankingTitle}</CardTitle>
            <CardDescription>{dict.dashboard.rankingSubtitle}</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={dict.dashboard.searchDistrictPlaceholder}
                aria-label={dict.dashboard.searchDistrictPlaceholder}
                className="h-9 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] pl-8 pr-3 text-sm"
              />
            </div>
            <select
              aria-label="Sort by"
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [by, dir] = e.target.value.split(":") as [
                  "rate" | "cases" | "name",
                  "desc" | "asc",
                ];
                setSortBy(by);
                setSortDir(dir);
              }}
              className="h-9 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs"
            >
              <option value="rate:desc">Rate (High → Low)</option>
              <option value="rate:asc">Rate (Low → High)</option>
              <option value="cases:desc">Cases (High → Low)</option>
              <option value="name:asc">Name (A → Z)</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0 sm:p-4">
          <DataTable
            caption={dict.dashboard.rankingTitle}
            columns={columns}
            rows={filteredDistricts}
            rowKey={(r) => r.districtId}
          />
        </CardContent>
      </Card>

      <EvidenceCard evidence={data.evidence} />
    </div>
  );
}
