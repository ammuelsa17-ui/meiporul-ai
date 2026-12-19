import { CRIME_CATEGORIES } from "@/data/categories";
import { TAMIL_NADU_DISTRICTS } from "@/data/districts";
import { DEMO_PERSONAS } from "@/data/demo-personas";
import { NOTIFICATION_TEMPLATES } from "@/data/notification-templates";
import type {
  CrimeStatisticRecord,
  DataQualityIssue,
  DatasetMetadata,
  PopulationRecord,
} from "@/types/domain";

export const SYNTHETIC_DATASET_SEED = "MEIPORUL-AI-2026-SEED-V1";
export const SYNTHETIC_DATASET_VERSION = "synth-tn-v1.0.0";
export const SYNTHETIC_DATASET_ID = "50000000-0000-4000-8000-000000000001";
export const SYNTHETIC_YEARS = [2021, 2022, 2023, 2024, 2025] as const;

export interface GeneratedSyntheticDataset {
  dataset: DatasetMetadata;
  populationRecords: PopulationRecord[];
  crimeStatistics: CrimeStatisticRecord[];
  dataQualityIssues: DataQualityIssue[];
}

function hashSeedToUint32(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicUuid(prefix: string, index: number): string {
  const hex = index.toString(16).padStart(12, "0");
  return `${prefix}-0000-4000-8000-${hex}`;
}

export function generateSyntheticDataset(
  seed: string = SYNTHETIC_DATASET_SEED
): GeneratedSyntheticDataset {
  const rng = createMulberry32(hashSeedToUint32(seed));

  const dataset: DatasetMetadata = {
    id: SYNTHETIC_DATASET_ID,
    version: SYNTHETIC_DATASET_VERSION,
    name: "Tamil Nadu Synthetic Civic Crime & Population Dataset (2021-2025)",
    isSynthetic: true,
    source: "MEIPORUL AI Deterministic Seeded Generator",
    license: "CC0-1.0 (Synthetic Demonstration Data)",
    methodology:
      "Independently generated synthetic figures across 38 districts, 5 years, and 12 mutually exclusive demo categories using Mulberry32 PRNG. Not derived from actual police or census figures.",
    randomSeed: seed,
    createdAt: "2026-01-01T00:00:00.000Z",
  };

  const populationRecords: PopulationRecord[] = [];
  const crimeStatistics: CrimeStatisticRecord[] = [];
  const dataQualityIssues: DataQualityIssue[] = [];

  const categoryWeights: Record<string, number> = {
    CAT_MURDER: 0.015,
    CAT_ATTEMPT_MURDER: 0.025,
    CAT_ROBBERY: 0.04,
    CAT_BURGLARY: 0.08,
    CAT_THEFT: 0.22,
    CAT_MV_THEFT: 0.11,
    CAT_ASSAULT: 0.14,
    CAT_KIDNAPPING: 0.012,
    CAT_FRAUD: 0.09,
    CAT_CYBERCRIME: 0.088,
    CAT_INTIMIDATION: 0.06,
    CAT_OTHER: 0.12,
  };

  let popIndex = 1;
  let crimeIndex = 1;
  let issueIndex = 1;

  for (let dIdx = 0; dIdx < TAMIL_NADU_DISTRICTS.length; dIdx += 1) {
    const district = TAMIL_NADU_DISTRICTS[dIdx]!;
    // Synthetic base population spanning small (~750k) to metro (~4.6M)
    let basePopulation = Math.round(750_000 + rng() * 2_400_000);
    if (district.districtCode === "TN-INT-03") {
      basePopulation = 4_600_000; // High-population metro for ranking reversal demo
    } else if (district.districtCode === "TN-INT-12") {
      basePopulation = 950_000; // Smaller district for ranking reversal demo
    } else if (district.districtCode === "TN-INT-04") {
      basePopulation = 3_200_000; // Historical normalization demo
    }

    const baseRatePerLakh = 220 + rng() * 240;

    for (let yIdx = 0; yIdx < SYNTHETIC_YEARS.length; yIdx += 1) {
      const year = SYNTHETIC_YEARS[yIdx]!;
      const growthFactor =
        district.districtCode === "TN-INT-04"
          ? Math.pow(1.045, yIdx) // Faster synthetic pop growth for historical normalization
          : Math.pow(1.012 + rng() * 0.008, yIdx);

      const yearPopulation = Math.round(basePopulation * growthFactor);

      // Curated Scenario: Missing population for TN-INT-19 in 2021
      const isMissingPopulation =
        district.districtCode === "TN-INT-19" && year === 2021;

      const popRecord: PopulationRecord = {
        id: deterministicUuid("60000000", popIndex++),
        districtId: district.id,
        datasetId: dataset.id,
        year,
        population: isMissingPopulation ? null : yearPopulation,
        dataStatus: isMissingPopulation ? "missing" : "valid",
      };
      populationRecords.push(popRecord);

      if (isMissingPopulation) {
        dataQualityIssues.push({
          id: deterministicUuid("80000000", issueIndex++),
          datasetId: dataset.id,
          issueType: "MISSING_POPULATION",
          severity: "warning",
          affectedRecordReference: `${district.districtCode}:${year}`,
          description: `Synthetic population record for ${district.nameEn} (${year}) is explicitly marked missing; normalized rates must be unavailable.`,
          status: "open",
        });
      }

      // Target district-year rate per lakh (synthetic)
      let targetRatePerLakh = baseRatePerLakh * (0.94 + rng() * 0.14);
      if (district.districtCode === "TN-INT-03" && year === 2024) {
        targetRatePerLakh = 300; // Higher raw count, lower rate than TN-INT-12
      } else if (district.districtCode === "TN-INT-12" && year === 2024) {
        targetRatePerLakh = 520; // Lower raw count, higher rate than TN-INT-03
      } else if (district.districtCode === "TN-INT-04") {
        // Historical normalization: absolute cases rise slightly while rate per lakh declines
        targetRatePerLakh = 320 - yIdx * 12;
      }

      const estimatedTotalCases = Math.round(
        (targetRatePerLakh / 100_000) * yearPopulation
      );

      for (const category of CRIME_CATEGORIES) {
        const weight = categoryWeights[category.categoryCode] ?? 0.05;
        const jitter = 0.85 + rng() * 0.3;

        // Curated missing crime record: TN-INT-01, CAT_CYBERCRIME, 2021
        const isMissingCrime =
          district.districtCode === "TN-INT-01" &&
          category.categoryCode === "CAT_CYBERCRIME" &&
          year === 2021;

        // Curated valid zero-count record: TN-INT-18, CAT_KIDNAPPING, 2023
        const isValidZero =
          district.districtCode === "TN-INT-18" &&
          category.categoryCode === "CAT_KIDNAPPING" &&
          year === 2023;

        let cases: number | null = Math.max(
          0,
          Math.round(estimatedTotalCases * weight * jitter)
        );
        if (isValidZero) {
          cases = 0;
        }
        if (isMissingCrime) {
          cases = null;
        }

        const statRecord: CrimeStatisticRecord = {
          id: deterministicUuid("70000000", crimeIndex++),
          districtId: district.id,
          categoryId: category.id,
          datasetId: dataset.id,
          year,
          registeredCases: cases,
          dataStatus: isMissingCrime ? "missing" : "valid",
        };
        crimeStatistics.push(statRecord);

        if (isMissingCrime) {
          dataQualityIssues.push({
            id: deterministicUuid("80000000", issueIndex++),
            datasetId: dataset.id,
            issueType: "MISSING_CRIME_RECORD",
            severity: "warning",
            affectedRecordReference: `${district.districtCode}:${category.categoryCode}:${year}`,
            description: `Synthetic crime statistic for ${district.nameEn} / ${category.nameEn} (${year}) is explicitly missing; must not be coerced to zero.`,
            status: "open",
          });
        }
      }
    }
  }

  return {
    dataset,
    populationRecords,
    crimeStatistics,
    dataQualityIssues,
  };
}

function escapeSql(value: string): string {
  return value.replace(/'/g, "''");
}

export function buildSeedSql(generated: GeneratedSyntheticDataset): string {
  const lines: string[] = [
    "-- MEIPORUL AI — Reproducible Synthetic Seed Script",
    `-- Generated from seed: ${generated.dataset.randomSeed} (version ${generated.dataset.version})`,
    "-- Demonstration Mode Only: 100% synthetic data & fictional personas.",
    "",
    "BEGIN;",
    "",
    "-- 1. Dataset Metadata",
    `INSERT INTO public.datasets (id, version, name, is_synthetic, source, license, methodology, random_seed, created_at) VALUES`,
    `  ('${generated.dataset.id}', '${escapeSql(generated.dataset.version)}', '${escapeSql(generated.dataset.name)}', TRUE, '${escapeSql(generated.dataset.source)}', '${escapeSql(generated.dataset.license)}', '${escapeSql(generated.dataset.methodology)}', '${escapeSql(generated.dataset.randomSeed)}', '${generated.dataset.createdAt}')`,
    `ON CONFLICT (version) DO NOTHING;`,
    "",
    "-- 2. 38 Tamil Nadu Districts",
    "INSERT INTO public.districts (id, district_code, name_en, name_ta, boundary_version, administrative_region, provenance) VALUES",
  ];

  lines.push(
    TAMIL_NADU_DISTRICTS.map(
      (d) =>
        `  ('${d.id}', '${escapeSql(d.districtCode)}', '${escapeSql(d.nameEn)}', '${escapeSql(d.nameTa)}', '${escapeSql(d.boundaryVersion)}', '${escapeSql(d.administrativeRegion)}', '${escapeSql(d.provenance)}')`
    ).join(",\n") + "\nON CONFLICT (district_code) DO NOTHING;\n"
  );

  lines.push(
    "-- 3. 12 Mutually Exclusive Demo Crime Categories",
    "INSERT INTO public.crime_categories (id, category_code, name_en, name_ta, description, inclusion_rules, exclusion_rules, is_demo_category) VALUES"
  );
  lines.push(
    CRIME_CATEGORIES.map(
      (c) =>
        `  ('${c.id}', '${escapeSql(c.categoryCode)}', '${escapeSql(c.nameEn)}', '${escapeSql(c.nameTa)}', '${escapeSql(c.description)}', '${escapeSql(c.inclusionRules)}', '${escapeSql(c.exclusionRules)}', TRUE)`
    ).join(",\n") + "\nON CONFLICT (category_code) DO NOTHING;\n"
  );

  lines.push(
    "-- 4. Fictional Demo Personas",
    "INSERT INTO public.demo_users (id, persona_code, fictional_display_name, role, avatar_reference, description, is_fictional) VALUES"
  );
  lines.push(
    DEMO_PERSONAS.map(
      (p) =>
        `  ('${p.id}', '${escapeSql(p.personaCode)}', '${escapeSql(p.fictionalDisplayName)}', '${escapeSql(p.role)}', '${escapeSql(p.avatarReference)}', '${escapeSql(p.description)}', TRUE)`
    ).join(",\n") + "\nON CONFLICT (persona_code) DO NOTHING;\n"
  );

  lines.push(
    "-- 5. Simulated Notification Templates",
    "INSERT INTO public.notification_templates (id, channel, template_code, subject_en, subject_ta, template_content_en, template_content_ta, is_simulated) VALUES"
  );
  lines.push(
    NOTIFICATION_TEMPLATES.map(
      (t) =>
        `  ('${t.id}', '${escapeSql(t.channel)}', '${escapeSql(t.templateCode)}', '${escapeSql(t.subjectEn)}', '${escapeSql(t.subjectTa)}', '${escapeSql(t.templateContentEn)}', '${escapeSql(t.templateContentTa)}', TRUE)`
    ).join(",\n") + "\nON CONFLICT (template_code) DO NOTHING;\n"
  );

  lines.push(
    `-- 6. Population Records (${generated.populationRecords.length} rows)`,
    "INSERT INTO public.population_records (id, district_id, dataset_id, year, population, data_status) VALUES"
  );
  lines.push(
    generated.populationRecords
      .map(
        (p) =>
          `  ('${p.id}', '${p.districtId}', '${p.datasetId}', ${p.year}, ${p.population === null ? "NULL" : p.population}, '${p.dataStatus}')`
      )
      .join(",\n") + "\nON CONFLICT (district_id, dataset_id, year) DO NOTHING;\n"
  );

  lines.push(
    `-- 7. Crime Statistics (${generated.crimeStatistics.length} rows)`,
    "INSERT INTO public.crime_statistics (id, district_id, category_id, dataset_id, year, registered_cases, data_status) VALUES"
  );
  lines.push(
    generated.crimeStatistics
      .map(
        (c) =>
          `  ('${c.id}', '${c.districtId}', '${c.categoryId}', '${c.datasetId}', ${c.year}, ${c.registeredCases === null ? "NULL" : c.registeredCases}, '${c.dataStatus}')`
      )
      .join(",\n") +
      "\nON CONFLICT (district_id, category_id, dataset_id, year) DO NOTHING;\n"
  );

  lines.push(
    `-- 8. Data Quality Issues (${generated.dataQualityIssues.length} rows)`,
    "INSERT INTO public.data_quality_issues (id, dataset_id, issue_type, severity, affected_record_reference, description, status) VALUES"
  );
  lines.push(
    generated.dataQualityIssues
      .map(
        (q) =>
          `  ('${q.id}', '${q.datasetId}', '${escapeSql(q.issueType)}', '${q.severity}', '${escapeSql(q.affectedRecordReference)}', '${escapeSql(q.description)}', '${q.status}')`
      )
      .join(",\n") + ";\n"
  );

  lines.push("COMMIT;");
  return lines.join("\n");
}
