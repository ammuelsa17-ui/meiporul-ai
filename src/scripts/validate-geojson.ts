import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { validateTamilNaduGeoJson } from "@/lib/geo/geo-validation";
import type { GeoManifest, TamilNaduGeoJson } from "@/lib/geo/types";

function main() {
  const geoPath = path.resolve(
    process.cwd(),
    "public/geo/tamil-nadu-districts.geojson"
  );
  const manifestPath = path.resolve(process.cwd(), "public/geo/manifest.json");

  if (!fs.existsSync(geoPath) || !fs.existsSync(manifestPath)) {
    throw new Error("Missing public/geo/tamil-nadu-districts.geojson or manifest.json");
  }

  const rawGeo = fs.readFileSync(geoPath, "utf8");
  const geojson = JSON.parse(rawGeo) as TamilNaduGeoJson;
  const manifest = JSON.parse(
    fs.readFileSync(manifestPath, "utf8")
  ) as GeoManifest;

  const actualHash = crypto.createHash("sha256").update(rawGeo).digest("hex");
  if (actualHash !== manifest.sha256Checksum) {
    throw new Error("GeoJSON checksum mismatch against manifest.json");
  }

  const report = validateTamilNaduGeoJson(geojson);
  if (!report.valid) {
    throw new Error(`GeoJSON validation failed: ${report.errors.join("; ")}`);
  }

  console.log(
    `GeoJSON validation PASSED: ${report.featureCount} features, ` +
      `${report.uniqueDistrictCodes} unique districts, bbox=${JSON.stringify(report.bbox)}`
  );
}

main();
