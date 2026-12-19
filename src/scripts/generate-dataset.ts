import fs from "node:fs";
import path from "node:path";
import { buildSeedSql, generateSyntheticDataset } from "@/data/seed-generator";

function main() {
  const generated = generateSyntheticDataset();
  const jsonPath = path.resolve(
    process.cwd(),
    "src/data/generated/synthetic-dataset.json"
  );
  const sqlPath = path.resolve(
    process.cwd(),
    "supabase/seed/0001_synthetic_seed.sql"
  );

  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.mkdirSync(path.dirname(sqlPath), { recursive: true });

  fs.writeFileSync(jsonPath, JSON.stringify(generated, null, 2) + "\n", "utf8");
  fs.writeFileSync(sqlPath, buildSeedSql(generated) + "\n", "utf8");

  console.log(
    `Generated synthetic dataset ${generated.dataset.version}: ` +
      `${generated.populationRecords.length} population records, ` +
      `${generated.crimeStatistics.length} crime statistic records, ` +
      `${generated.dataQualityIssues.length} data quality issues.`
  );
}

main();
