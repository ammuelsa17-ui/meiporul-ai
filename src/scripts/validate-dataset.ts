import fs from "node:fs";
import path from "node:path";
import { CRIME_CATEGORIES } from "@/data/categories";
import { TAMIL_NADU_DISTRICTS } from "@/data/districts";
import {
  generateSyntheticDataset,
  type GeneratedSyntheticDataset,
} from "@/data/seed-generator";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`Dataset validation failed: ${message}`);
  }
}

function main() {
  const jsonPath = path.resolve(
    process.cwd(),
    "src/data/generated/synthetic-dataset.json"
  );
  assert(fs.existsSync(jsonPath), "synthetic-dataset.json does not exist");

  const raw = fs.readFileSync(jsonPath, "utf8");
  const diskData = JSON.parse(raw) as GeneratedSyntheticDataset;
  const freshData = generateSyntheticDataset();

  assert(
    JSON.stringify(diskData) === JSON.stringify(freshData),
    "On-disk synthetic-dataset.json does not match deterministic generator output"
  );
  assert(TAMIL_NADU_DISTRICTS.length === 38, "Expected 38 Tamil Nadu districts");
  assert(CRIME_CATEGORIES.length === 12, "Expected 12 crime categories");
  assert(
    diskData.populationRecords.length === 190,
    `Expected 190 population records, got ${diskData.populationRecords.length}`
  );
  assert(
    diskData.crimeStatistics.length === 2280,
    `Expected 2280 crime statistic records, got ${diskData.crimeStatistics.length}`
  );

  const missingPop = diskData.populationRecords.filter(
    (r) => r.dataStatus === "missing" && r.population === null
  );
  const missingCrime = diskData.crimeStatistics.filter(
    (r) => r.dataStatus === "missing" && r.registeredCases === null
  );
  const zeroCrime = diskData.crimeStatistics.filter(
    (r) => r.dataStatus === "valid" && r.registeredCases === 0
  );

  assert(missingPop.length >= 1, "Expected at least 1 explicit missing population record");
  assert(missingCrime.length >= 1, "Expected at least 1 explicit missing crime record");
  assert(zeroCrime.length >= 1, "Expected at least 1 valid zero-count crime record");

  console.log(
    `Dataset validation PASSED: 38 districts, 12 categories, ` +
      `${diskData.populationRecords.length} population rows (${missingPop.length} missing), ` +
      `${diskData.crimeStatistics.length} crime rows (${missingCrime.length} missing, ${zeroCrime.length} valid zero).`
  );
}

main();
