import type { StructuredValidationIssue } from "@/lib/validation/warning-codes";

export interface EvidenceRecord {
  evidenceId: string;
  datasetVersion: string;
  isSynthetic: true;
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
  warnings: StructuredValidationIssue[];
  limitations: string[];
  provenanceNote: string;
}
