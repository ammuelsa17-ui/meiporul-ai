import type { StructuredValidationIssue } from "@/lib/validation/warning-codes";

export interface RateCalculationResult {
  ratePerLakh: number | null;
  registeredCases: number | null;
  population: number | null;
  available: boolean;
  warnings: StructuredValidationIssue[];
}

export interface DifferenceResult {
  absoluteDifference: number | null;
  percentageDifference: number | null;
  available: boolean;
  warnings: StructuredValidationIssue[];
}

export interface YearOverYearResult {
  previousYear: number;
  currentYear: number;
  previousValue: number | null;
  currentValue: number | null;
  absoluteChange: number | null;
  percentageChange: number | null;
  warnings: StructuredValidationIssue[];
}

export interface DistrictAggregationItem {
  districtId: string;
  registeredCases: number | null;
  population: number | null;
  ratePerLakh: number | null;
  includedCategories: number;
  expectedCategories: number;
  isComplete: boolean;
  warnings: StructuredValidationIssue[];
}

export interface CategoryAggregationItem {
  categoryId: string;
  registeredCases: number | null;
  applicablePopulation: number | null;
  ratePerLakh: number | null;
  includedDistricts: number;
  expectedDistricts: number;
  isComplete: boolean;
  warnings: StructuredValidationIssue[];
}

export interface StatewideRateResult {
  totalRegisteredCases: number;
  totalApplicablePopulation: number;
  ratePerLakh: number | null;
  includedDistrictIds: string[];
  excludedDistrictIds: string[];
  expectedDistrictCount: number;
  isCompleteCoverage: boolean;
  warnings: StructuredValidationIssue[];
}

export interface HistoricalTrendPoint {
  year: number;
  registeredCases: number | null;
  population: number | null;
  ratePerLakh: number | null;
  casesYoYAbsolute: number | null;
  casesYoYPercent: number | null;
  rateYoYAbsolute: number | null;
  rateYoYPercent: number | null;
  isCompleteCoverage: boolean;
  warnings: StructuredValidationIssue[];
}

export interface RankedDistrictItem {
  rank: number | null;
  districtId: string;
  value: number | null;
  isTied: boolean;
}
