import type { CrimeStatisticRecord, PopulationRecord } from "@/types/domain";
import { calculateCrimeRate } from "@/lib/analytics/rates";
import type {
  CategoryAggregationItem,
  DistrictAggregationItem,
  StatewideRateResult,
} from "@/lib/analytics/types";
import { assessDistrictCoverage } from "@/lib/validation/completeness";
import {
  createValidationIssue,
  WARNING_CODES,
  type StructuredValidationIssue,
} from "@/lib/validation/warning-codes";

export function aggregateByDistrict(params: {
  crimeRecords: readonly CrimeStatisticRecord[];
  populationRecords: readonly PopulationRecord[];
  districtIds: readonly string[];
  expectedCategoryCount: number;
}): DistrictAggregationItem[] {
  const popByDistrict = new Map<string, PopulationRecord>();
  for (const pop of params.populationRecords) {
    popByDistrict.set(pop.districtId, pop);
  }

  const crimesByDistrict = new Map<string, CrimeStatisticRecord[]>();
  for (const rec of params.crimeRecords) {
    const list = crimesByDistrict.get(rec.districtId) ?? [];
    list.push(rec);
    crimesByDistrict.set(rec.districtId, list);
  }

  return params.districtIds.map((districtId) => {
    const warnings: StructuredValidationIssue[] = [];
    const recs = crimesByDistrict.get(districtId) ?? [];
    const popRec = popByDistrict.get(districtId);
    const population =
      popRec && popRec.dataStatus === "valid" && popRec.population !== null && popRec.population > 0
        ? popRec.population
        : null;

    if (!popRec || popRec.dataStatus === "missing" || popRec.population === null) {
      warnings.push(
        createValidationIssue({
          code: WARNING_CODES.MISSING_POPULATION,
          severity: "warning",
          blocking: false,
          recordRef: districtId,
          messageKey: "analytics.missingPopulation",
          description: "Population missing for district; normalized rate unavailable.",
        })
      );
    } else if (popRec.population <= 0) {
      warnings.push(
        createValidationIssue({
          code: WARNING_CODES.INVALID_POPULATION,
          severity: "error",
          blocking: true,
          recordRef: districtId,
          messageKey: "analytics.invalidPopulation",
          description: "Population must be positive.",
        })
      );
    }

    let totalCases = 0;
    let validCategoryCount = 0;

    for (const rec of recs) {
      if (rec.dataStatus === "valid" && rec.registeredCases !== null && rec.registeredCases >= 0) {
        totalCases += rec.registeredCases;
        validCategoryCount += 1;
      } else if (rec.dataStatus === "missing" || rec.registeredCases === null) {
        warnings.push(
          createValidationIssue({
            code: WARNING_CODES.MISSING_CRIME_VALUE,
            severity: "warning",
            blocking: false,
            recordRef: `${districtId}:${rec.categoryId}:${rec.year}`,
            messageKey: "analytics.missingCrimeValue",
            description: "Missing crime count excluded from sum; not converted to zero.",
          })
        );
      } else {
        warnings.push(
          createValidationIssue({
            code: WARNING_CODES.INVALID_CRIME_COUNT,
            severity: "error",
            blocking: true,
            recordRef: `${districtId}:${rec.categoryId}:${rec.year}`,
            messageKey: "analytics.invalidCrimeCount",
          })
        );
      }
    }

    const isComplete =
      validCategoryCount >= params.expectedCategoryCount && population !== null;

    if (validCategoryCount < params.expectedCategoryCount) {
      warnings.push(
        createValidationIssue({
          code: WARNING_CODES.INCOMPLETE_COVERAGE,
          severity: "warning",
          blocking: false,
          recordRef: districtId,
          messageKey: "analytics.incompleteCategoryCoverage",
          description: `District has ${validCategoryCount} of ${params.expectedCategoryCount} valid category records.`,
          context: {
            includedCategories: validCategoryCount,
            expectedCategories: params.expectedCategoryCount,
          },
        })
      );
    }

    const registeredCases = validCategoryCount > 0 ? totalCases : null;
    const rateResult = calculateCrimeRate(registeredCases, population, districtId);

    return {
      districtId,
      registeredCases,
      population,
      ratePerLakh: rateResult.ratePerLakh,
      includedCategories: validCategoryCount,
      expectedCategories: params.expectedCategoryCount,
      isComplete,
      warnings,
    };
  });
}

/**
 * Computes population-weighted statewide rate using complete-case aggregation:
 * only districts with valid population AND complete valid category data contribute
 * to BOTH numerator and denominator (never double-counting district population).
 */
export function calculateStatewideRate(params: {
  crimeRecords: readonly CrimeStatisticRecord[];
  populationRecords: readonly PopulationRecord[];
  expectedDistrictIds: readonly string[];
  expectedCategoryCount: number;
  contextRef?: string;
}): StatewideRateResult {
  const districtAggs = aggregateByDistrict({
    crimeRecords: params.crimeRecords,
    populationRecords: params.populationRecords,
    districtIds: params.expectedDistrictIds,
    expectedCategoryCount: params.expectedCategoryCount,
  });

  const includedDistrictIds: string[] = [];
  const excludedDistrictIds: string[] = [];
  const warnings: StructuredValidationIssue[] = [];
  let totalCases = 0;
  let totalPopulation = 0;

  for (const d of districtAggs) {
    if (d.isComplete && d.registeredCases !== null && d.population !== null) {
      includedDistrictIds.push(d.districtId);
      totalCases += d.registeredCases;
      totalPopulation += d.population; // Added once per district, never per category
    } else {
      excludedDistrictIds.push(d.districtId);
      warnings.push(...d.warnings);
    }
  }

  const coverage = assessDistrictCoverage(
    includedDistrictIds,
    params.expectedDistrictIds.length,
    params.contextRef ?? "statewide"
  );
  warnings.push(...coverage.issues);

  const rateResult =
    includedDistrictIds.length > 0
      ? calculateCrimeRate(totalCases, totalPopulation, params.contextRef ?? "statewide")
      : { ratePerLakh: null, warnings: [] };

  return {
    totalRegisteredCases: totalCases,
    totalApplicablePopulation: totalPopulation,
    ratePerLakh: rateResult.ratePerLakh,
    includedDistrictIds,
    excludedDistrictIds,
    expectedDistrictCount: params.expectedDistrictIds.length,
    isCompleteCoverage: coverage.isComplete,
    warnings,
  };
}

export function aggregateByCategory(params: {
  crimeRecords: readonly CrimeStatisticRecord[];
  populationRecords: readonly PopulationRecord[];
  categoryIds: readonly string[];
  expectedDistrictCount: number;
}): CategoryAggregationItem[] {
  const popByDistrict = new Map<string, number>();
  for (const pop of params.populationRecords) {
    if (pop.dataStatus === "valid" && pop.population !== null && pop.population > 0) {
      popByDistrict.set(pop.districtId, pop.population);
    }
  }

  return params.categoryIds.map((categoryId) => {
    const warnings: StructuredValidationIssue[] = [];
    const recs = params.crimeRecords.filter((r) => r.categoryId === categoryId);

    let totalCases = 0;
    const includedDistricts = new Set<string>();
    let applicablePopulation = 0;

    for (const rec of recs) {
      const pop = popByDistrict.get(rec.districtId);
      if (
        rec.dataStatus === "valid" &&
        rec.registeredCases !== null &&
        rec.registeredCases >= 0 &&
        pop !== undefined
      ) {
        totalCases += rec.registeredCases;
        if (!includedDistricts.has(rec.districtId)) {
          includedDistricts.add(rec.districtId);
          applicablePopulation += pop;
        }
      }
    }

    const coverage = assessDistrictCoverage(
      [...includedDistricts],
      params.expectedDistrictCount,
      categoryId
    );
    warnings.push(...coverage.issues);

    const registeredCases = includedDistricts.size > 0 ? totalCases : null;
    const rate =
      registeredCases !== null && applicablePopulation > 0
        ? calculateCrimeRate(registeredCases, applicablePopulation, categoryId).ratePerLakh
        : null;

    return {
      categoryId,
      registeredCases,
      applicablePopulation: includedDistricts.size > 0 ? applicablePopulation : null,
      ratePerLakh: rate,
      includedDistricts: includedDistricts.size,
      expectedDistricts: params.expectedDistrictCount,
      isComplete: coverage.isComplete,
      warnings,
    };
  });
}
