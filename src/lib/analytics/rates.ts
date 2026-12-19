import type { RateCalculationResult } from "@/lib/analytics/types";
import {
  createValidationIssue,
  WARNING_CODES,
  type StructuredValidationIssue,
} from "@/lib/validation/warning-codes";

export const PER_LAKH_MULTIPLIER = 100_000;

/**
 * Computes registered crime rate per 100,000 (1 lakh) population.
 * Returns unavailable (ratePerLakh: null) if cases or population are missing/invalid.
 * Valid 0 cases with positive population yields 0.
 */
export function calculateCrimeRate(
  registeredCases: number | null | undefined,
  population: number | null | undefined,
  recordRef: string = "rate"
): RateCalculationResult {
  const warnings: StructuredValidationIssue[] = [];

  if (registeredCases === null || registeredCases === undefined) {
    warnings.push(
      createValidationIssue({
        code: WARNING_CODES.MISSING_CRIME_VALUE,
        severity: "warning",
        blocking: false,
        recordRef,
        messageKey: "analytics.rateUnavailableMissingCases",
        description: "Registered cases missing; crime rate cannot be calculated.",
      })
    );
    return {
      ratePerLakh: null,
      registeredCases: null,
      population: population ?? null,
      available: false,
      warnings,
    };
  }

  if (
    !Number.isFinite(registeredCases) ||
    !Number.isInteger(registeredCases) ||
    registeredCases < 0
  ) {
    warnings.push(
      createValidationIssue({
        code: WARNING_CODES.INVALID_CRIME_COUNT,
        severity: "error",
        blocking: true,
        recordRef,
        messageKey: "analytics.invalidCrimeCount",
        description: "Registered cases must be a non-negative integer.",
      })
    );
    return {
      ratePerLakh: null,
      registeredCases,
      population: population ?? null,
      available: false,
      warnings,
    };
  }

  if (population === null || population === undefined) {
    warnings.push(
      createValidationIssue({
        code: WARNING_CODES.MISSING_POPULATION,
        severity: "warning",
        blocking: false,
        recordRef,
        messageKey: "analytics.rateUnavailableMissingPopulation",
        description: "Population missing; normalized rate is unavailable.",
      })
    );
    return {
      ratePerLakh: null,
      registeredCases,
      population: null,
      available: false,
      warnings,
    };
  }

  if (!Number.isFinite(population) || population <= 0) {
    warnings.push(
      createValidationIssue({
        code: WARNING_CODES.INVALID_POPULATION,
        severity: "error",
        blocking: true,
        recordRef,
        messageKey: "analytics.invalidPopulation",
        description: "Population must be positive to compute a normalized rate.",
      })
    );
    return {
      ratePerLakh: null,
      registeredCases,
      population,
      available: false,
      warnings,
    };
  }

  if (registeredCases === 0) {
    return {
      ratePerLakh: 0,
      registeredCases: 0,
      population,
      available: true,
      warnings,
    };
  }

  return {
    ratePerLakh: (registeredCases * PER_LAKH_MULTIPLIER) / population,
    registeredCases,
    population,
    available: true,
    warnings,
  };
}

/**
 * Exact integer cross-multiplication for comparing two crime rates (casesA / popA vs casesB / popB)
 * without floating-point precision loss.
 * Returns -1 if A < B, 0 if A === B, 1 if A > B.
 */
export function compareRatesExact(
  casesA: number,
  popA: number,
  casesB: number,
  popB: number
): -1 | 0 | 1 {
  if (
    Number.isInteger(casesA) &&
    Number.isInteger(popA) &&
    Number.isInteger(casesB) &&
    Number.isInteger(popB)
  ) {
    const left = BigInt(casesA) * BigInt(popB);
    const right = BigInt(casesB) * BigInt(popA);
    if (left < right) return -1;
    if (left > right) return 1;
    return 0;
  }

  const rateA = (casesA / popA) * PER_LAKH_MULTIPLIER;
  const rateB = (casesB / popB) * PER_LAKH_MULTIPLIER;
  if (Math.abs(rateA - rateB) < 1e-12) return 0;
  return rateA < rateB ? -1 : 1;
}

/**
 * Rounds a number strictly for presentation (default 2 decimal places).
 */
export function roundForPresentation(
  value: number | null,
  decimals: number = 2
): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}
