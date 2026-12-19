import type { EvidenceRecord } from "@/lib/evidence/evidence-types";
import {
  buildDeterministicEvidenceId,
  STANDARD_INTERPRETATION_LIMITATIONS,
  SYNTHETIC_PROVENANCE_NOTE,
} from "@/lib/evidence/provenance";
import type { StructuredValidationIssue } from "@/lib/validation/warning-codes";

export function buildStatisticalEvidence(params: {
  datasetVersion: string;
  districtIds: string[];
  categoryId: string | "ALL";
  years: number[];
  sourceRecordIds: string[];
  metricName: string;
  metricValue: number | string | null;
  unit: string;
  formulaId: string;
  calculationInputs: Record<string, number | string | null>;
  dataCoverage: {
    includedCount: number;
    expectedCount: number;
    isComplete: boolean;
  };
  warnings?: StructuredValidationIssue[];
  extraLimitations?: string[];
}): EvidenceRecord {
  const evidenceId = buildDeterministicEvidenceId({
    datasetVersion: params.datasetVersion,
    formulaId: params.formulaId,
    districtIds: params.districtIds,
    categoryId: params.categoryId,
    years: params.years,
    metricName: params.metricName,
    calculationInputs: params.calculationInputs,
  });

  return {
    evidenceId,
    datasetVersion: params.datasetVersion,
    isSynthetic: true,
    districtIds: [...params.districtIds],
    categoryId: params.categoryId,
    years: [...params.years],
    sourceRecordIds: [...params.sourceRecordIds].sort(),
    metricName: params.metricName,
    metricValue: params.metricValue,
    unit: params.unit,
    formulaId: params.formulaId,
    calculationInputs: params.calculationInputs,
    dataCoverage: params.dataCoverage,
    warnings: params.warnings ?? [],
    limitations: [
      ...STANDARD_INTERPRETATION_LIMITATIONS,
      ...(params.extraLimitations ?? []),
    ],
    provenanceNote: SYNTHETIC_PROVENANCE_NOTE,
  };
}
