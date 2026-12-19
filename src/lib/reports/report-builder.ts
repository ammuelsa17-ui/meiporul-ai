import crypto from "node:crypto";
import { roundForPresentation } from "@/lib/analytics/rates";
import type { CrimeStatisticsRepository } from "@/lib/database/contracts";
import type { EvidenceRecord } from "@/lib/evidence/evidence-types";
import { STANDARD_INTERPRETATION_LIMITATIONS } from "@/lib/evidence/provenance";
import { serializeToSafeCsv } from "@/lib/reports/csv-serializer";
import {
  getDashboardOverview,
  getGisMetricLayer,
} from "@/lib/services/analytics-service";
import { compareDistrictsService } from "@/lib/services/comparison-service";
import type { Locale } from "@/types/domain";

export type ReportScope = "statewide_overview" | "district_comparison";

export interface GeneratedReport {
  reportId: string;
  title: string;
  scope: ReportScope;
  year: number;
  categoryId: string;
  datasetVersion: string;
  isSynthetic: true;
  generatedAt: string;
  methodology: string;
  summary: string;
  rows: Array<{
    code: string;
    nameEn: string;
    nameTa: string;
    registeredCases: number | null;
    population: number | null;
    ratePerLakh: number | null;
    completeness: string;
  }>;
  evidence: EvidenceRecord[];
  limitations: string[];
  csvContent: string;
}

export async function buildVerifiedStatisticalReport(params: {
  repo: CrimeStatisticsRepository;
  scope: ReportScope;
  year: number;
  categoryId?: string;
  districtAId?: string;
  districtBId?: string;
  locale: Locale;
}): Promise<GeneratedReport> {
  const categoryId = params.categoryId ?? "ALL";
  const generatedAt = new Date().toISOString();

  if (
    params.scope === "district_comparison" &&
    params.districtAId &&
    params.districtBId
  ) {
    const cmp = await compareDistrictsService(params.repo, {
      districtAId: params.districtAId,
      districtBId: params.districtBId,
      yearA: params.year,
      categoryId,
      locale: params.locale,
    });

    const dA = cmp.comparison.districtA;
    const dB = cmp.comparison.districtB;
    const title = `Comparison Report: ${dA.nameEn} vs ${dB.nameEn} (${params.year})`;

    const rows = [dA, dB].map((d) => ({
      code: d.districtCode,
      nameEn: d.nameEn,
      nameTa: d.nameTa,
      registeredCases: d.registeredCases,
      population: d.population,
      ratePerLakh: roundForPresentation(d.ratePerLakh, 2),
      completeness: d.isCompleteCoverage ? "Complete" : "Partial",
    }));

    const csvContent = serializeToSafeCsv({
      metadataRows: [
        ["Platform", "MEIPORUL AI (Beyond Numbers. Towards Truth.)"],
        ["Report Title", title],
        ["Dataset Version", cmp.comparison.datasetVersion],
        ["Synthetic Disclosure", "100% Synthetic Demonstration Data — Not Real Crime Statistics"],
        ["Methodology", "Rate per Lakh = (Registered Cases * 100,000) / Population"],
        ["Generated At", generatedAt],
      ],
      headers: [
        "District Code",
        "District (EN)",
        "District (TA)",
        "Registered Cases",
        "Population",
        "Rate per Lakh",
        "Coverage",
      ],
      rows: rows.map((r) => [
        r.code,
        r.nameEn,
        r.nameTa,
        r.registeredCases,
        r.population,
        r.ratePerLakh,
        r.completeness,
      ]),
    });

    return {
      reportId: `rep_${crypto.randomUUID().slice(0, 12)}`,
      title,
      scope: params.scope,
      year: params.year,
      categoryId,
      datasetVersion: cmp.comparison.datasetVersion,
      isSynthetic: true,
      generatedAt,
      methodology:
        "Rate per Lakh = (Registered Cases × 100,000) / Population. Ranking reversals evaluated via exact integer cross-multiplication.",
      summary: cmp.explanation.summary,
      rows,
      evidence: cmp.comparison.evidence,
      limitations: [...STANDARD_INTERPRETATION_LIMITATIONS],
      csvContent,
    };
  }

  // Statewide Overview Report
  const [overview, gisLayer] = await Promise.all([
    getDashboardOverview(params.repo, {
      year: params.year,
      categoryId,
      locale: params.locale,
    }),
    getGisMetricLayer(params.repo, {
      year: params.year,
      categoryId,
      locale: params.locale,
    }),
  ]);

  const title = `Tamil Nadu Statewide Synthetic Report (${params.year})`;
  const rows = gisLayer.features.map((f) => ({
    code: f.districtCode,
    nameEn: f.nameEn,
    nameTa: f.nameTa,
    registeredCases: f.registeredCases,
    population: f.population,
    ratePerLakh: roundForPresentation(f.ratePerLakh, 2),
    completeness: f.isComplete ? "Complete" : "Partial",
  }));

  const csvContent = serializeToSafeCsv({
    metadataRows: [
      ["Platform", "MEIPORUL AI (Beyond Numbers. Towards Truth.)"],
      ["Report Title", title],
      ["Dataset Version", overview.datasetVersion],
      ["Synthetic Disclosure", "100% Synthetic Demonstration Data — Not Real Crime Statistics"],
      [
        "Statewide Weighted Rate",
        String(roundForPresentation(overview.statewide.ratePerLakh, 2) ?? "Unavailable"),
      ],
      ["District Coverage", `${overview.statewide.includedDistrictIds.length}/${overview.districtCount}`],
      ["Generated At", generatedAt],
    ],
    headers: [
      "District Code",
      "District (EN)",
      "District (TA)",
      "Registered Cases",
      "Population",
      "Rate per Lakh",
      "Coverage",
    ],
    rows: rows.map((r) => [
      r.code,
      r.nameEn,
      r.nameTa,
      r.registeredCases,
      r.population,
      r.ratePerLakh,
      r.completeness,
    ]),
  });

  return {
    reportId: `rep_${crypto.randomUUID().slice(0, 12)}`,
    title,
    scope: "statewide_overview",
    year: params.year,
    categoryId,
    datasetVersion: overview.datasetVersion,
    isSynthetic: true,
    generatedAt,
    methodology:
      "Statewide Weighted Rate = (Sum of Valid District Cases × 100,000) / (Sum of Applicable District Populations). Missing values are never coerced to zero.",
    summary: `Statewide synthetic total: ${overview.statewide.totalRegisteredCases.toLocaleString("en-US")} cases; weighted rate: ${roundForPresentation(overview.statewide.ratePerLakh, 2) ?? "Unavailable"} per lakh (${overview.statewide.includedDistrictIds.length}/${overview.districtCount} districts).`,
    rows,
    evidence: [overview.evidence],
    limitations: [...STANDARD_INTERPRETATION_LIMITATIONS],
    csvContent,
  };
}
