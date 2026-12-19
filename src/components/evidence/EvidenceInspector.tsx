"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import type { EvidenceRecord } from "@/lib/evidence/evidence-types";
import type { Dictionary } from "@/lib/i18n";

export function EvidenceInspector({
  evidence,
  dict,
}: {
  evidence: EvidenceRecord;
  dict: Dictionary;
}) {
  return (
    <Card className="border-[var(--border-default)]">
      <CardContent className="space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            <ShieldCheck
              className="h-4 w-4 text-[var(--action-primary)]"
              aria-hidden="true"
            />
            <span>{dict.evidence.title}</span>
          </span>
          <Badge variant="amber">{dict.common.demoShort}</Badge>
        </div>

        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-[var(--text-muted)]">{dict.evidence.evidenceId}</dt>
            <dd className="break-all tabular-nums font-mono font-medium text-[var(--text-primary)]">
              {evidence.evidenceId}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--text-muted)]">{dict.evidence.formula}</dt>
            <dd className="break-all font-mono text-[var(--text-secondary)]">
              {evidence.formulaId}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--text-muted)]">{dict.evidence.unit}</dt>
            <dd className="font-mono text-[var(--text-secondary)]">
              {evidence.unit}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--text-muted)]">{dict.evidence.coverage}</dt>
            <dd className="tabular-nums text-[var(--text-secondary)]">
              {evidence.dataCoverage.includedCount}/{evidence.dataCoverage.expectedCount}
            </dd>
          </div>
        </dl>

        <details className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2">
          <summary className="cursor-pointer font-medium text-[var(--text-primary)]">
            {dict.evidence.expandDetails}
          </summary>
          <div className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-2">
            <div>
              <span className="font-semibold text-[var(--text-secondary)]">
                {dict.evidence.datasetVersion}:{" "}
              </span>
              <span className="font-mono">{evidence.datasetVersion}</span>
            </div>
            <div>
              <span className="font-semibold text-[var(--text-secondary)]">
                {dict.evidence.inputs}:{" "}
              </span>
              <span className="break-all font-mono">
                {JSON.stringify(evidence.calculationInputs)}
              </span>
            </div>
            <div>
              <span className="font-semibold text-[var(--text-secondary)]">
                {dict.evidence.sourceRecords}:{" "}
              </span>
              <span className="font-mono">
                {evidence.sourceRecordIds.length} record(s)
              </span>
            </div>
            <div>
              <p className="font-semibold text-[var(--text-secondary)]">
                {dict.evidence.limitations}:
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[var(--text-muted)]">
                {evidence.limitations.map((lim) => (
                  <li key={lim}>{lim}</li>
                ))}
              </ul>
            </div>
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
