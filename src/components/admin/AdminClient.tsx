"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { RotateCcw, Send, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { MetricCard, WarningPanel } from "@/components/ui/DataDisplay";
import { SkeletonLoader } from "@/components/ui/States";
import type { DemoAuditLogRecord } from "@/lib/database/contracts";
import { formatLocalizedDate, type Dictionary } from "@/lib/i18n";
import type {
  DataQualityIssue,
  Locale,
  NotificationChannel,
  NotificationTemplate,
} from "@/types/domain";

interface AdminOverviewData {
  workspaceSummary: {
    savedComparisons: number;
    savedClaims: number;
    notifications: number;
    sessionExpiresAt: string;
    role: string;
  };
  datasetInfo: {
    version: string;
    isSynthetic: boolean;
    districtCount: number;
    categoryCount: number;
    qualityIssues: DataQualityIssue[];
  };
  templates: NotificationTemplate[];
}

export function AdminClient({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [auditLogs, setAuditLogs] = useState<DemoAuditLogRecord[]>([]);
  const [denied, setDenied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [templateCode, setTemplateCode] = useState("DATASET_UPDATED");
  const [channel, setChannel] = useState<NotificationChannel>("email_preview");
  const [simStatus, setSimStatus] = useState<string | null>(null);

  const refreshAdminData = async () => {
    try {
      const [ovRes, audRes] = await Promise.all([
        fetch("/api/v1/demo/admin/overview", { cache: "no-store" }),
        fetch("/api/v1/demo/admin/audit", { cache: "no-store" }),
      ]);
      if (ovRes.status === 401 || ovRes.status === 403) {
        setDenied(true);
        return;
      }
      const [ovJson, audJson] = await Promise.all([ovRes.json(), audRes.json()]);
      setOverview(ovJson.data);
      setAuditLogs(audJson.data?.auditLogs ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/v1/demo/admin/overview", { cache: "no-store" }),
      fetch("/api/v1/demo/admin/audit", { cache: "no-store" }),
    ])
      .then(async ([ovRes, audRes]) => {
        if (cancelled) return;
        if (ovRes.status === 401 || ovRes.status === 403) {
          setDenied(true);
          return;
        }
        const [ovJson, audJson] = await Promise.all([ovRes.json(), audRes.json()]);
        if (cancelled) return;
        setOverview(ovJson.data);
        setAuditLogs(audJson.data?.auditLogs ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSimulate = async () => {
    setSimStatus(null);
    const res = await fetch("/api/v1/demo/admin/notifications/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateCode, channel, locale }),
    });
    if (res.ok) {
      setSimStatus(`Preview generated (${templateCode} / ${channel})`);
      void refreshAdminData();
    }
  };

  const handleReset = async () => {
    const res = await fetch("/api/v1/demo/admin/reset", { method: "POST" });
    if (res.ok) {
      setSimStatus("Current demo workspace reset.");
      void refreshAdminData();
    }
  };

  if (loading) return <SkeletonLoader className="h-64 w-full" />;

  if (denied || !overview) {
    return (
      <div className="space-y-4">
        <WarningPanel
          severity="warning"
          title={dict.admin.accessDeniedTitle}
          message={dict.admin.accessDeniedBody}
        />
        <Link
          href={`/${locale}/demo`}
          className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--action-primary)] px-4 text-sm font-semibold text-white"
        >
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          <span>{dict.demoAuth.goToDemoAuth}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{dict.admin.title}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {dict.admin.subtitle}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void handleReset()}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{dict.admin.resetBtn}</span>
        </Button>
      </div>

      {/* Workspace Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label={dict.workspace.comparisonsTab}
          value={String(overview.workspaceSummary.savedComparisons)}
        />
        <MetricCard
          label={dict.workspace.claimsTab}
          value={String(overview.workspaceSummary.savedClaims)}
        />
        <MetricCard
          label={dict.nav.items.notifications}
          value={String(overview.workspaceSummary.notifications)}
        />
      </div>

      {/* Read-only Dataset Info */}
      <Card>
        <CardHeader>
          <CardTitle>{dict.admin.datasetInfoTitle}</CardTitle>
          <CardDescription>
            {overview.datasetInfo.version} • {overview.datasetInfo.districtCount} districts •{" "}
            {overview.datasetInfo.categoryCount} categories
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {overview.datasetInfo.qualityIssues.map((q) => (
            <div
              key={q.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] bg-[var(--bg-subtle)] p-2.5"
            >
              <span className="font-mono font-semibold">{q.issueType}</span>
              <span className="text-[var(--text-secondary)]">{q.affectedRecordReference}</span>
              <Badge variant="amber">{q.severity}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Notification Simulator */}
      <Card>
        <CardHeader>
          <CardTitle>{dict.admin.simulatorTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="adm-tpl" className="block text-xs font-medium text-[var(--text-muted)]">
                Template
              </label>
              <select
                id="adm-tpl"
                value={templateCode}
                onChange={(e) => setTemplateCode(e.target.value)}
                className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
              >
                {overview.templates.map((t) => (
                  <option key={t.id} value={t.templateCode}>
                    {t.templateCode}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="adm-ch" className="block text-xs font-medium text-[var(--text-muted)]">
                Channel
              </label>
              <select
                id="adm-ch"
                value={channel}
                onChange={(e) => setChannel(e.target.value as NotificationChannel)}
                className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
              >
                <option value="in_app">in_app</option>
                <option value="email_preview">email_preview</option>
                <option value="sms_preview">sms_preview</option>
                <option value="push_preview">push_preview</option>
              </select>
            </div>
          </div>

          <Button variant="primary" size="sm" onClick={() => void handleSimulate()}>
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{dict.admin.simulateBtn}</span>
          </Button>

          {simStatus && (
            <WarningPanel
              severity="info"
              title={dict.notifications.simulatedBadge}
              message={simStatus}
            />
          )}
        </CardContent>
      </Card>

      {/* Audit Trail */}
      <Card>
        <CardHeader>
          <CardTitle>{dict.admin.auditTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] px-3 py-2"
            >
              <span className="font-mono font-semibold">{log.actionCode}</span>
              <span className="text-[var(--text-muted)]">
                {formatLocalizedDate(log.createdAt, locale)}
              </span>
              <Badge variant={log.status === "denied" ? "amber" : "teal"}>
                {log.status}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
