import React from "react";
import { AlertTriangle, Info, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import type { EvidenceRecord } from "@/lib/evidence/evidence-types";
import { cn } from "@/lib/cn";

export function MetricCard({
  label,
  value,
  unit,
  badge,
}: {
  label: string;
  value: string;
  unit?: string;
  badge?: string;
}) {
  return (
    <Card className="border-t-2 border-t-[var(--action-primary)] transition-colors duration-150 hover:border-[var(--border-default)]">
      <CardContent className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
            {label}
          </span>
          {badge && <Badge variant="outline">{badge}</Badge>}
        </div>
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="tabular-nums text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[1.75rem]">
            {value}
          </span>
          {unit && (
            <span className="text-xs font-medium text-[var(--text-muted)]">{unit}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function WarningPanel({
  title,
  message,
  severity = "warning",
  className,
}: {
  title: string;
  message: string;
  severity?: "warning" | "info";
  className?: string;
}) {
  const isWarning = severity === "warning";
  return (
    <div
      role={isWarning ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-[var(--radius-md)] border border-l-4 px-4 py-3 text-sm",
        isWarning
          ? "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]"
          : "border-[var(--status-info-border)] bg-[var(--status-info-bg)] text-[var(--status-info-text)]",
        className
      )}
    >
      {isWarning ? (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 leading-relaxed opacity-95">{message}</p>
      </div>
    </div>
  );
}

export function DemoBanner({
  label,
  datasetVersion,
}: {
  label: string;
  datasetVersion: string;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-4 py-1.5 text-xs font-medium text-[var(--status-warning-text)]"
    >
      <span className="inline-flex items-center gap-1.5">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
      <span className="tabular-nums font-mono text-[11px]">
        {datasetVersion}
      </span>
    </div>
  );
}

export function EvidenceCard({ evidence }: { evidence: EvidenceRecord }) {
  return (
    <Card className="border-[var(--border-default)] border-l-4 border-l-[var(--action-primary)] bg-[var(--bg-subtle)]/40">
      <CardContent className="space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            <ShieldCheck
              className="h-4 w-4 text-[var(--action-primary)]"
              aria-hidden="true"
            />
            <span>Evidence Provenance</span>
          </span>
          <Badge variant="amber">Synthetic Demo</Badge>
        </div>
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div>
            <dt className="text-[var(--text-muted)]">Evidence ID</dt>
            <dd className="tabular-nums font-mono font-medium text-[var(--text-primary)]">
              {evidence.evidenceId}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--text-muted)]">Formula</dt>
            <dd className="font-mono text-[var(--text-secondary)]">
              {evidence.formulaId}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--text-muted)]">Coverage</dt>
            <dd className="tabular-nums text-[var(--text-secondary)]">
              {evidence.dataCoverage.includedCount}/
              {evidence.dataCoverage.expectedCount}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
