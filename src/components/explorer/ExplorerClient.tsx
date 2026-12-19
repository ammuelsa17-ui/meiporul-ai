"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Compass, Map as MapIcon, RotateCcw, Search, Table as TableIcon } from "lucide-react";
import type { DistrictMetricFeature } from "@/components/dashboard/DashboardClient";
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
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorState, SkeletonLoader } from "@/components/ui/States";
import { roundForPresentation } from "@/lib/analytics/rates";
import { explainCrimeRate } from "@/lib/explanations/deterministic-explainer";
import {
  buildChoroplethBins,
  MISSING_DATA_FILL_COLOR,
} from "@/lib/geo/choropleth";
import type { TamilNaduGeoJson } from "@/lib/geo/types";
import { formatLocalizedNumber, type Dictionary } from "@/lib/i18n";
import type { CrimeCategory, Locale } from "@/types/domain";

const LeafletChoroplethMap = dynamic(
  () =>
    import("@/components/explorer/LeafletChoroplethMap").then(
      (mod) => mod.LeafletChoroplethMap
    ),
  {
    ssr: false,
    loading: () => <SkeletonLoader className="h-[460px] w-full" />,
  }
);

export function ExplorerClient({
  locale,
  dict,
  initialFeatures,
  categories,
  datasetVersion,
}: {
  locale: Locale;
  dict: Dictionary;
  initialFeatures: DistrictMetricFeature[];
  categories: CrimeCategory[];
  datasetVersion: string;
}) {
  const [geojson, setGeojson] = useState<TamilNaduGeoJson | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [year, setYear] = useState<number>(2024);
  const [categoryId, setCategoryId] = useState<string>("ALL");
  const [metric, setMetric] = useState<"rate" | "cases">("rate");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"map" | "table">("map");
  const [selectedDistrictId, setSelectedDistrictId] = useState<string | null>(
    initialFeatures[0]?.districtId ?? null
  );
  const [fitTrigger, setFitTrigger] = useState(0);
  const [features, setFeatures] =
    useState<DistrictMetricFeature[]>(initialFeatures);
  const [loading, setLoading] = useState(false);

  // Load self-contained GeoJSON once on client
  useEffect(() => {
    let cancelled = false;
    fetch("/geo/tamil-nadu-districts.geojson")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load GeoJSON boundary asset.");
        return res.json();
      })
      .then((json: TamilNaduGeoJson) => {
        if (!cancelled) setGeojson(json);
      })
      .catch((err) => {
        if (!cancelled) {
          setGeoError(
            err instanceof Error ? err.message : "GeoJSON unavailable."
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Refresh map metrics when year or category changes
  useEffect(() => {
    if (year === 2024 && categoryId === "ALL") {
      return;
    }
    let cancelled = false;
    const qs = new URLSearchParams({
      year: String(year),
      categoryId,
      locale,
    });
    fetch(`/api/v1/map?${qs.toString()}`)
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.data?.features) {
          setFeatures(json.data.features);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [year, categoryId, locale]);

  const activeFeatures =
    year === 2024 && categoryId === "ALL" ? initialFeatures : features;

  const featuresByCode = useMemo(
    () => new Map(activeFeatures.map((f) => [f.districtCode, f])),
    [activeFeatures]
  );

  const bins = useMemo(() => {
    const vals = activeFeatures.map((f) =>
      !f.isComplete
        ? null
        : metric === "cases"
          ? f.registeredCases
          : f.ratePerLakh
    );
    return buildChoroplethBins(vals, metric === "cases" ? 0 : 1);
  }, [activeFeatures, metric]);

  const filteredTableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeFeatures.filter((f) => {
      if (!q) return true;
      return (
        f.nameEn.toLowerCase().includes(q) ||
        f.nameTa.toLowerCase().includes(q) ||
        f.districtCode.toLowerCase().includes(q)
      );
    });
  }, [activeFeatures, searchQuery]);

  const selectedDistrict = useMemo(
    () => activeFeatures.find((f) => f.districtId === selectedDistrictId) ?? null,
    [activeFeatures, selectedDistrictId]
  );

  const selectedExplanation = useMemo(() => {
    if (!selectedDistrict) return null;
    return explainCrimeRate({
      locale,
      districtName:
        locale === "ta" ? selectedDistrict.nameTa : selectedDistrict.nameEn,
      registeredCases: selectedDistrict.registeredCases,
      population: selectedDistrict.population,
      ratePerLakh: selectedDistrict.ratePerLakh,
    });
  }, [selectedDistrict, locale]);

  const handleReset = () => {
    setYear(2024);
    setCategoryId("ALL");
    setMetric("rate");
    setSearchQuery("");
    setFitTrigger((n) => n + 1);
  };

  const columns: ColumnDef<DistrictMetricFeature>[] = [
    {
      key: "name",
      header: dict.shell.tableHeaders.district,
      render: (r) => (
        <button
          type="button"
          onClick={() => setSelectedDistrictId(r.districtId)}
          className="text-left font-medium text-[var(--action-primary)] hover:underline cursor-pointer"
        >
          {locale === "ta" ? r.nameTa : r.nameEn}
        </button>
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
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dict.explorer.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {dict.explorer.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === "map" ? "primary" : "outline"}
            size="sm"
            onClick={() => setViewMode("map")}
          >
            <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.explorer.mapTab}</span>
          </Button>
          <Button
            variant={viewMode === "table" ? "primary" : "outline"}
            size="sm"
            onClick={() => setViewMode("table")}
          >
            <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.explorer.tableTab}</span>
          </Button>
        </div>
      </div>

      {/* Map Filter Bar */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="exp-year"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              {dict.dashboard.filterYear}
            </label>
            <select
              id="exp-year"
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
              htmlFor="exp-category"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              {dict.dashboard.filterCategory}
            </label>
            <select
              id="exp-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
            >
              <option value="ALL">{dict.dashboard.filterAllCategories}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "ta" ? c.nameTa : c.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="exp-metric"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              {dict.dashboard.filterMetric}
            </label>
            <select
              id="exp-metric"
              value={metric}
              onChange={(e) => setMetric(e.target.value as "rate" | "cases")}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
            >
              <option value="rate">{dict.dashboard.metricRate}</option>
              <option value="cases">{dict.dashboard.metricCases}</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="exp-search"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              {dict.dashboard.filterDistrict}
            </label>
            <div className="relative mt-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                id="exp-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  const q = val.trim().toLowerCase();
                  if (q) {
                    const matches = activeFeatures.filter(
                      (f) =>
                        f.nameEn.toLowerCase().includes(q) ||
                        f.nameTa.toLowerCase().includes(q) ||
                        f.districtCode.toLowerCase().includes(q)
                    );
                    if (matches.length === 1) {
                      setSelectedDistrictId(matches[0]!.districtId);
                    }
                  }
                }}
                placeholder={dict.dashboard.searchDistrictPlaceholder}
                className="h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] pl-8 pr-3 text-sm"
              />
            </div>
          </div>

          <div className="flex items-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFitTrigger((n) => n + 1)}
              className="h-9 flex-1"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.explorer.fitState}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              aria-label={dict.explorer.resetView}
              className="h-9 px-2.5"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {geoError && (
        <ErrorState title="GeoJSON Error" description={geoError} />
      )}

      {/* Main Split: Map/Table + District Profile Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {viewMode === "map" ? (
            <>
              {loading || !geojson ? (
                <SkeletonLoader className="h-[460px] w-full" />
              ) : (
                <LeafletChoroplethMap
                  geojson={geojson}
                  featuresByCode={featuresByCode}
                  bins={bins}
                  metric={metric}
                  selectedDistrictId={selectedDistrictId}
                  locale={locale}
                  onSelectDistrict={(id) => setSelectedDistrictId(id)}
                  fitTrigger={fitTrigger}
                />
              )}

              {/* Dynamic Legend */}
              <Card>
                <CardContent className="space-y-2 py-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{dict.explorer.legendTitle}</span>
                    <span className="text-[var(--text-muted)]">
                      {metric === "cases"
                        ? dict.dashboard.metricCases
                        : dict.landing.perLakhUnit}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {bins.map((b) => (
                      <span key={b.index} className="inline-flex items-center gap-1.5">
                        <span
                          className="inline-block h-3 w-4 rounded-xs border border-[var(--border-default)]"
                          style={{ backgroundColor: b.color }}
                          aria-hidden="true"
                        />
                        <span className="tabular-nums">{b.label}</span>
                      </span>
                    ))}
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="inline-block h-3 w-4 rounded-xs border border-dashed border-[var(--text-muted)]"
                        style={{ backgroundColor: MISSING_DATA_FILL_COLOR }}
                        aria-hidden="true"
                      />
                      <span>{dict.explorer.missingDataLabel}</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {dict.explorer.geoAttribution}
                  </p>
                </CardContent>
              </Card>
            </>
          ) : (
            <DataTable
              caption={dict.explorer.title}
              columns={columns}
              rows={filteredTableRows}
              rowKey={(r) => r.districtId}
            />
          )}
        </div>

        {/* District Information Panel */}
        <div className="lg:col-span-5">
          <Card className="lg:sticky lg:top-20">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle>
                    {selectedDistrict
                      ? locale === "ta"
                        ? selectedDistrict.nameTa
                        : selectedDistrict.nameEn
                      : dict.explorer.noDistrictSelected}
                  </CardTitle>
                  <CardDescription>
                    {selectedDistrict
                      ? `${selectedDistrict.nameEn} / ${selectedDistrict.nameTa} • ${selectedDistrict.districtCode}`
                      : dict.explorer.selectDistrictPrompt}
                  </CardDescription>
                </div>
                {selectedDistrict && (
                  <Badge variant={selectedDistrict.isComplete ? "teal" : "amber"}>
                    {selectedDistrict.isComplete ? "Complete" : "Partial"}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedDistrict ? (
                <>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3">
                      <dt className="text-xs text-[var(--text-muted)]">
                        {dict.explorer.casesLabel}
                      </dt>
                      <dd className="tabular-nums text-lg font-bold">
                        {formatLocalizedNumber(
                          selectedDistrict.registeredCases,
                          locale,
                          0
                        )}
                      </dd>
                    </div>
                    <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3">
                      <dt className="text-xs text-[var(--text-muted)]">
                        {dict.explorer.rateLabel}
                      </dt>
                      <dd className="tabular-nums text-lg font-bold">
                        {formatLocalizedNumber(
                          roundForPresentation(selectedDistrict.ratePerLakh, 2),
                          locale,
                          2
                        )}
                      </dd>
                    </div>
                    <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3">
                      <dt className="text-xs text-[var(--text-muted)]">
                        {dict.explorer.populationLabel}
                      </dt>
                      <dd className="tabular-nums font-semibold">
                        {formatLocalizedNumber(
                          selectedDistrict.population,
                          locale,
                          0
                        )}
                      </dd>
                    </div>
                    <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3">
                      <dt className="text-xs text-[var(--text-muted)]">
                        {dict.explorer.yearLabel}
                      </dt>
                      <dd className="tabular-nums font-semibold">
                        {year} ({datasetVersion})
                      </dd>
                    </div>
                  </dl>

                  {selectedExplanation && (
                    <WarningPanel
                      severity="info"
                      title={dict.dashboard.insightTitle}
                      message={`${selectedExplanation.summary} ${selectedExplanation.disclaimer}`}
                    />
                  )}

                  <p className="text-xs text-[var(--text-muted)]">
                    {dict.explorer.methodologyLabel}
                  </p>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Link
                      href={`/${locale}/compare?districtA=${selectedDistrict.districtId}&year=${year}&category=${categoryId}`}
                      className="inline-flex h-9 w-full items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      {dict.compare.title} →
                    </Link>
                    <Link
                      href={`/${locale}/insights?district=${selectedDistrict.districtId}&year=${year}&q=${encodeURIComponent(locale === "ta" ? `${selectedDistrict.nameTa} ${year} விகிதத்தை விளக்குக` : `Explain ${selectedDistrict.nameEn} ${year} rate`)}`}
                      className="inline-flex h-9 w-full items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--action-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      {dict.nav.items.insights} →
                    </Link>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">
                  {dict.explorer.selectDistrictPrompt}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
