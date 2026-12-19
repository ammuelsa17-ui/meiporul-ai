"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { MetricCard, WarningPanel } from "@/components/ui/DataDisplay";
import { EmptyState, SkeletonLoader } from "@/components/ui/States";
import type {
  SavedClaimRecord,
  SavedComparisonRecord,
  SavedReportRecord,
} from "@/lib/database/contracts";
import { formatLocalizedDate, type Dictionary } from "@/lib/i18n";
import type { Locale } from "@/types/domain";

export function WorkspaceClient({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const [tab, setTab] = useState<"comparisons" | "claims" | "reports">("comparisons");
  const [comparisons, setComparisons] = useState<SavedComparisonRecord[]>([]);
  const [claims, setClaims] = useState<SavedClaimRecord[]>([]);
  const [reports, setReports] = useState<SavedReportRecord[]>([]);
  const [unauth, setUnauth] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/v1/workspace/comparisons", { cache: "no-store" }),
      fetch("/api/v1/workspace/claims", { cache: "no-store" }),
      fetch("/api/v1/workspace/reports", { cache: "no-store" }),
    ])
      .then(async ([cRes, clRes, rRes]) => {
        if (cancelled) return;
        if (cRes.status === 401 || clRes.status === 401 || rRes.status === 401) {
          setUnauth(true);
          return;
        }
        const [cJson, clJson, rJson] = await Promise.all([
          cRes.json(),
          clRes.json(),
          rRes.json(),
        ]);
        if (cancelled) return;
        setComparisons(cJson.data?.comparisons ?? []);
        setClaims(clJson.data?.claims ?? []);
        setReports(rJson.data?.reports ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const deleteComparison = async (id: string) => {
    await fetch(`/api/v1/workspace/comparisons/${id}`, { method: "DELETE" });
    setComparisons((prev) => prev.filter((c) => c.id !== id));
  };

  const deleteClaim = async (id: string) => {
    await fetch(`/api/v1/workspace/claims/${id}`, { method: "DELETE" });
    setClaims((prev) => prev.filter((c) => c.id !== id));
  };

  const deleteReport = async (id: string) => {
    await fetch(`/api/v1/workspace/reports/${id}`, { method: "DELETE" });
    setReports((prev) => prev.filter((r) => r.id !== id));
  };

  if (loading) return <SkeletonLoader className="h-64 w-full" />;

  if (unauth) {
    return (
      <div className="space-y-4">
        <WarningPanel
          severity="info"
          title={dict.demoAuth.signInPromptTitle}
          message={dict.demoAuth.signInPromptBody}
        />
        <Link
          href={`/${locale}/demo`}
          className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-[var(--action-primary)] px-4 text-sm font-semibold text-white"
        >
          {dict.demoAuth.goToDemoAuth}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{dict.workspace.title}</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {dict.workspace.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label={dict.workspace.comparisonsTab}
          value={String(comparisons.length)}
        />
        <MetricCard label={dict.workspace.claimsTab} value={String(claims.length)} />
        <MetricCard label={dict.workspace.reportsTab} value={String(reports.length)} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant={tab === "comparisons" ? "primary" : "outline"}
          size="sm"
          onClick={() => setTab("comparisons")}
        >
          {dict.workspace.comparisonsTab}
        </Button>
        <Button
          variant={tab === "claims" ? "primary" : "outline"}
          size="sm"
          onClick={() => setTab("claims")}
        >
          {dict.workspace.claimsTab}
        </Button>
        <Button
          variant={tab === "reports" ? "primary" : "outline"}
          size="sm"
          onClick={() => setTab("reports")}
        >
          {dict.workspace.reportsTab}
        </Button>
      </div>

      {tab === "comparisons" && (
        <div className="space-y-3">
          {comparisons.length === 0 ? (
            <EmptyState
              title={dict.workspace.comparisonsTab}
              description={dict.workspace.emptyComparisons}
            />
          ) : (
            comparisons.map((item) => {
              const p = item.comparisonParameters as Record<string, string | number | boolean>;
              const reopenHref = `/${locale}/compare?districtA=${String(p.districtAId)}&districtB=${String(p.districtBId)}&year=${String(p.yearA)}&category=${String(p.categoryId ?? "ALL")}`;
              return (
                <Card key={item.id}>
                  <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{item.title}</CardTitle>
                      <CardDescription>
                        {formatLocalizedDate(item.createdAt, locale)} • {String(p.yearA)}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {p.reversalDetected && (
                        <Badge variant="amber">Reversal</Badge>
                      )}
                      <Link
                        href={reopenHref}
                        className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--border-default)] px-3 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                      >
                        <span>{dict.workspace.reopenBtn}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={dict.workspace.deleteBtn}
                        onClick={() => void deleteComparison(item.id)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </CardHeader>
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === "claims" && (
        <div className="space-y-3">
          {claims.length === 0 ? (
            <EmptyState
              title={dict.workspace.claimsTab}
              description={dict.workspace.emptyClaims}
            />
          ) : (
            claims.map((cl) => {
              const p = cl.claimParameters as Record<string, string | number>;
              return (
                <Card key={cl.id}>
                  <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">
                        {dict.validate.verdicts[cl.verdict]}
                      </CardTitle>
                      <CardDescription>
                        {formatLocalizedDate(cl.createdAt, locale)} • Year {String(p.year)}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="teal">{cl.verdict}</Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={dict.workspace.deleteBtn}
                        onClick={() => void deleteClaim(cl.id)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </CardHeader>
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === "reports" && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <EmptyState
              title={dict.workspace.reportsTab}
              description={dict.reportsPage.emptyReports}
            />
          ) : (
            reports.map((rep) => {
              const m = rep.reportMetadata as Record<string, string | number>;
              const reopenHref = `/${locale}/reports?scope=${String(m.scope ?? "statewide_overview")}&year=${String(m.year ?? 2024)}`;
              return (
                <Card key={rep.id}>
                  <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">
                        {String(m.title ?? "Statistical Report")}
                      </CardTitle>
                      <CardDescription>
                        {formatLocalizedDate(rep.createdAt, locale)} • {String(m.datasetVersion ?? "")}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={reopenHref}
                        className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--border-default)] px-3 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                      >
                        <span>{dict.workspace.reopenBtn}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={dict.workspace.deleteBtn}
                        onClick={() => void deleteReport(rep.id)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </CardHeader>
                </Card>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
