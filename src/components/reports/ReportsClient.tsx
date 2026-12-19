"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bookmark, Download, FileText, Printer } from "lucide-react";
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
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorState, SkeletonLoader } from "@/components/ui/States";
import { formatLocalizedDate, formatLocalizedNumber, type Dictionary } from "@/lib/i18n";
import type { GeneratedReport, ReportScope } from "@/lib/reports/report-builder";
import type { CrimeCategory, District, Locale } from "@/types/domain";

type ReportRow = GeneratedReport["rows"][number];

export function ReportsClient({
  locale,
  dict,
  districts,
  categories,
  initialReport,
}: {
  locale: Locale;
  dict: Dictionary;
  districts: District[];
  categories: CrimeCategory[];
  initialReport: GeneratedReport;
}) {
  const searchParams = useSearchParams();
  const [scope, setScope] = useState<ReportScope>(() =>
    searchParams.get("scope") === "district_comparison"
      ? "district_comparison"
      : initialReport.scope
  );
  const [year, setYear] = useState<number>(() => {
    const y = Number(searchParams.get("year"));
    return y >= 2021 && y <= 2025 ? y : initialReport.year;
  });
  const [categoryId, setCategoryId] = useState<string>(
    () => searchParams.get("category") || initialReport.categoryId
  );
  const [districtAId, setDistrictAId] = useState<string>(
    () => searchParams.get("districtA") || districts[2]!.id
  );
  const [districtBId, setDistrictBId] = useState<string>(
    () => searchParams.get("districtB") || districts[11]!.id
  );

  const [report, setReport] = useState<GeneratedReport>(initialReport);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "needs_auth">("idle");

  const generateReport = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSaveState("idle");
    try {
      const qs = new URLSearchParams({
        scope,
        year: String(year),
        category: categoryId,
        locale,
        format: "json",
        ...(scope === "district_comparison"
          ? { districtA: districtAId, districtB: districtBId }
          : {}),
      });
      const res = await fetch(`/api/v1/reports/export?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || "Failed to generate report.");
      }
      setReport(json.data.report);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Report generation failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadCsv = () => {
    const blob = new Blob([report.csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `meiporul-${report.scope}-${report.year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveReport = async () => {
    setSaveState("idle");
    const res = await fetch("/api/v1/workspace/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: report.title,
        scope: report.scope,
        year: report.year,
        categoryId: report.categoryId,
        ...(report.scope === "district_comparison"
          ? { districtAId, districtBId }
          : {}),
        evidenceIds: report.evidence.map((e) => e.evidenceId),
      }),
    });
    if (res.status === 401) {
      setSaveState("needs_auth");
      return;
    }
    if (res.ok) setSaveState("saved");
  };

  const columns: ColumnDef<ReportRow>[] = [
    { key: "code", header: "Code", render: (r) => r.code },
    {
      key: "name",
      header: dict.shell.tableHeaders.district,
      render: (r) => (locale === "ta" ? r.nameTa : r.nameEn),
    },
    {
      key: "cases",
      header: dict.shell.tableHeaders.cases,
      align: "right",
      render: (r) => formatLocalizedNumber(r.registeredCases, locale, 0),
    },
    {
      key: "pop",
      header: dict.shell.tableHeaders.population,
      align: "right",
      render: (r) => formatLocalizedNumber(r.population, locale, 0),
    },
    {
      key: "rate",
      header: dict.shell.tableHeaders.rate,
      align: "right",
      render: (r) => formatLocalizedNumber(r.ratePerLakh, locale, 2),
    },
    {
      key: "cov",
      header: dict.shell.tableHeaders.coverage,
      render: (r) => r.completeness,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dict.reportsPage.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {dict.reportsPage.subtitle}
          </p>
        </div>
        <Badge variant="amber">{report.datasetVersion}</Badge>
      </div>

      {/* Report Builder Controls */}
      <Card className="no-print">
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="rep-scope" className="block text-xs font-medium text-[var(--text-muted)]">
              {dict.reportsPage.scopeLabel}
            </label>
            <select
              id="rep-scope"
              value={scope}
              onChange={(e) => setScope(e.target.value as ReportScope)}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
            >
              <option value="statewide_overview">{dict.reportsPage.scopeStatewide}</option>
              <option value="district_comparison">{dict.reportsPage.scopeComparison}</option>
            </select>
          </div>

          <div>
            <label htmlFor="rep-year" className="block text-xs font-medium text-[var(--text-muted)]">
              {dict.dashboard.filterYear}
            </label>
            <select
              id="rep-year"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
            >
              {[2021, 2022, 2023, 2024, 2025].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rep-cat" className="block text-xs font-medium text-[var(--text-muted)]">
              {dict.dashboard.filterCategory}
            </label>
            <select
              id="rep-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
            >
              <option value="ALL">{dict.dashboard.filterAllCategories}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "ta" ? c.nameTa : c.nameEn}
                </option>
              ))}
            </select>
          </div>

          {scope === "district_comparison" && (
            <>
              <div>
                <label htmlFor="rep-da" className="block text-xs font-medium text-[var(--text-muted)]">
                  {dict.compare.districtALabel}
                </label>
                <select
                  id="rep-da"
                  value={districtAId}
                  onChange={(e) => setDistrictAId(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {locale === "ta" ? d.nameTa : d.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rep-db" className="block text-xs font-medium text-[var(--text-muted)]">
                  {dict.compare.districtBLabel}
                </label>
                <select
                  id="rep-db"
                  value={districtBId}
                  onChange={(e) => setDistrictBId(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 text-sm"
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {locale === "ta" ? d.nameTa : d.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="flex items-end">
            <Button variant="primary" size="sm" onClick={() => void generateReport()} className="h-9 w-full">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.reportsPage.generateBtn}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Export & Save Actions */}
      <div className="no-print flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={handleDownloadCsv}>
          <Download className="h-3.5 w-3.5 text-[var(--action-primary)]" aria-hidden="true" />
          <span>{dict.reportsPage.downloadCsvBtn}</span>
        </Button>
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="h-3.5 w-3.5 text-[var(--action-primary)]" aria-hidden="true" />
          <span>{dict.reportsPage.printPdfBtn}</span>
        </Button>
        <Button variant="outline" size="sm" onClick={() => void handleSaveReport()}>
          <Bookmark className="h-3.5 w-3.5 text-[var(--action-primary)]" aria-hidden="true" />
          <span>
            {saveState === "saved"
              ? dict.workspace.savedBadge
              : dict.reportsPage.saveReportBtn}
          </span>
        </Button>
      </div>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {saveState === "saved" ? `Status: ${dict.workspace.savedBadge}` : ""}
      </div>

      {saveState === "needs_auth" && (
        <WarningPanel
          severity="info"
          title={dict.demoAuth.signInPromptTitle}
          message={`${dict.demoAuth.signInPromptBody} (/${locale}/demo)`}
        />
      )}

      {errorMsg && <ErrorState title="Report Error" description={errorMsg} />}

      {loading ? (
        <SkeletonLoader className="h-64 w-full" />
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>{report.title}</CardTitle>
                  <CardDescription>
                    {report.reportId} • {report.datasetVersion} •{" "}
                    {formatLocalizedDate(report.generatedAt, locale)}
                  </CardDescription>
                </div>
                <Badge variant="amber">{dict.common.demoBadge}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-[var(--text-primary)]">{report.summary}</p>
              <div className="rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-3 text-xs">
                <p className="font-semibold text-[var(--text-primary)]">
                  {dict.reportsPage.methodologyLabel}
                </p>
                <p className="mt-1 text-[var(--text-secondary)]">{report.methodology}</p>
              </div>
              <DataTable
                caption={report.title}
                columns={columns}
                rows={report.rows}
                rowKey={(r) => r.code}
              />
            </CardContent>
          </Card>

          {report.evidence[0] && (
            <EvidenceInspector evidence={report.evidence[0]} dict={dict} />
          )}

          <WarningPanel
            severity="warning"
            title={dict.reportsPage.limitationsLabel}
            message={report.limitations.join(" ")}
          />
        </div>
      )}
    </div>
  );
}
