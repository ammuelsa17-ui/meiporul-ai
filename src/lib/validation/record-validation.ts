import type { CrimeStatisticRecord, PopulationRecord } from "@/types/domain";
import {
  createValidationIssue,
  WARNING_CODES,
  type StructuredValidationIssue,
} from "@/lib/validation/warning-codes";

export function validatePopulationRecord(
  record: PopulationRecord
): StructuredValidationIssue[] {
  const issues: StructuredValidationIssue[] = [];
  const ref = `${record.districtId}:${record.year}`;

  if (record.dataStatus === "missing" || record.population === null) {
    issues.push(
      createValidationIssue({
        code: WARNING_CODES.MISSING_POPULATION,
        severity: "warning",
        blocking: false,
        recordRef: ref,
        messageKey: "validation.missingPopulation",
        description: "Population value is missing; normalized rate is unavailable.",
      })
    );
    return issues;
  }

  if (!Number.isFinite(record.population) || record.population <= 0) {
    issues.push(
      createValidationIssue({
        code: WARNING_CODES.INVALID_POPULATION,
        severity: "error",
        blocking: true,
        recordRef: ref,
        messageKey: "validation.invalidPopulation",
        description: "Population must be a positive finite number.",
        context: { population: record.population },
      })
    );
  }

  return issues;
}

export function validateCrimeRecord(
  record: CrimeStatisticRecord
): StructuredValidationIssue[] {
  const issues: StructuredValidationIssue[] = [];
  const ref = `${record.districtId}:${record.categoryId}:${record.year}`;

  if (record.dataStatus === "missing" || record.registeredCases === null) {
    issues.push(
      createValidationIssue({
        code: WARNING_CODES.MISSING_CRIME_VALUE,
        severity: "warning",
        blocking: false,
        recordRef: ref,
        messageKey: "validation.missingCrimeValue",
        description: "Registered case count is missing and must not be coerced to zero.",
      })
    );
    return issues;
  }

  if (
    !Number.isFinite(record.registeredCases) ||
    !Number.isInteger(record.registeredCases) ||
    record.registeredCases < 0
  ) {
    issues.push(
      createValidationIssue({
        code: WARNING_CODES.INVALID_CRIME_COUNT,
        severity: "error",
        blocking: true,
        recordRef: ref,
        messageKey: "validation.invalidCrimeCount",
        description: "Registered cases must be a non-negative integer.",
        context: { registeredCases: record.registeredCases },
      })
    );
  }

  return issues;
}

export function detectDuplicateRecords<T>(
  records: readonly T[],
  keyFn: (record: T) => string,
  label: string
): StructuredValidationIssue[] {
  const seen = new Set<string>();
  const issues: StructuredValidationIssue[] = [];

  for (const record of records) {
    const key = keyFn(record);
    if (seen.has(key)) {
      issues.push(
        createValidationIssue({
          code: WARNING_CODES.DUPLICATE_RECORD,
          severity: "error",
          blocking: true,
          recordRef: key,
          messageKey: "validation.duplicateRecord",
          description: `Duplicate ${label} record detected for key ${key}.`,
        })
      );
    } else {
      seen.add(key);
    }
  }

  return issues;
}

export interface DatasetValidationResult {
  validPopulations: PopulationRecord[];
  validCrimes: CrimeStatisticRecord[];
  issues: StructuredValidationIssue[];
  hasBlockingErrors: boolean;
}

export function validateDatasetRecords(params: {
  populations: readonly PopulationRecord[];
  crimes: readonly CrimeStatisticRecord[];
  expectedDistrictIds?: readonly string[];
  expectedCategoryIds?: readonly string[];
  expectedYears?: readonly number[];
  expectedDatasetId?: string;
}): DatasetValidationResult {
  const issues: StructuredValidationIssue[] = [];

  issues.push(
    ...detectDuplicateRecords(
      params.populations,
      (p) => `${p.districtId}:${p.datasetId}:${p.year}`,
      "population"
    ),
    ...detectDuplicateRecords(
      params.crimes,
      (c) => `${c.districtId}:${c.categoryId}:${c.datasetId}:${c.year}`,
      "crime_statistic"
    )
  );

  const validPopulations: PopulationRecord[] = [];
  for (const pop of params.populations) {
    if (params.expectedDatasetId && pop.datasetId !== params.expectedDatasetId) {
      issues.push(
        createValidationIssue({
          code: WARNING_CODES.DATASET_VERSION_MISMATCH,
          severity: "error",
          blocking: true,
          recordRef: `${pop.districtId}:${pop.year}`,
          messageKey: "validation.datasetVersionMismatch",
          context: { actualDatasetId: pop.datasetId, expectedDatasetId: params.expectedDatasetId },
        })
      );
      continue;
    }
    const recIssues = validatePopulationRecord(pop);
    issues.push(...recIssues);
    if (recIssues.length === 0) {
      validPopulations.push(pop);
    }
  }

  const validCrimes: CrimeStatisticRecord[] = [];
  for (const crime of params.crimes) {
    if (params.expectedDatasetId && crime.datasetId !== params.expectedDatasetId) {
      issues.push(
        createValidationIssue({
          code: WARNING_CODES.DATASET_VERSION_MISMATCH,
          severity: "error",
          blocking: true,
          recordRef: `${crime.districtId}:${crime.categoryId}:${crime.year}`,
          messageKey: "validation.datasetVersionMismatch",
          context: { actualDatasetId: crime.datasetId, expectedDatasetId: params.expectedDatasetId },
        })
      );
      continue;
    }
    const recIssues = validateCrimeRecord(crime);
    issues.push(...recIssues);
    if (recIssues.length === 0) {
      validCrimes.push(crime);
    }
  }

  // Detect completely absent expected crime records
  if (
    params.expectedDistrictIds &&
    params.expectedCategoryIds &&
    params.expectedYears
  ) {
    const presentKeys = new Set(
      params.crimes.map((c) => `${c.districtId}:${c.categoryId}:${c.year}`)
    );
    for (const dId of params.expectedDistrictIds) {
      for (const cId of params.expectedCategoryIds) {
        for (const year of params.expectedYears) {
          const key = `${dId}:${cId}:${year}`;
          if (!presentKeys.has(key)) {
            issues.push(
              createValidationIssue({
                code: WARNING_CODES.MISSING_CRIME_RECORD,
                severity: "warning",
                blocking: false,
                recordRef: key,
                messageKey: "validation.missingCrimeRecord",
                description: "Expected district-category-year record is completely absent.",
              })
            );
          }
        }
      }
    }
  }

  return {
    validPopulations,
    validCrimes,
    issues,
    hasBlockingErrors: issues.some((i) => i.blocking),
  };
}
