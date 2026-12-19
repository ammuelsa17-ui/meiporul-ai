import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { resolveDistrictFromGeoName } from "@/lib/geo/district-mapping";
import { validateTamilNaduGeoJson } from "@/lib/geo/geo-validation";
import type {
  GeoManifest,
  GeoPolygonFeature,
  TamilNaduGeoJson,
} from "@/lib/geo/types";

interface RawFeature {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: unknown;
  };
}

function perpendicularDistance(
  pt: [number, number],
  lineStart: [number, number],
  lineEnd: [number, number]
): number {
  const [x, y] = pt;
  const [x1, y1] = lineStart;
  const [x2, y2] = lineEnd;
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) {
    return Math.hypot(x - x1, y - y1);
  }
  const num = Math.abs(dy * x - dx * y + x2 * y1 - y2 * x1);
  const den = Math.hypot(dx, dy);
  return num / den;
}

function douglasPeucker(
  points: Array<[number, number]>,
  tolerance: number
): Array<[number, number]> {
  if (points.length <= 4) return points;
  let maxDist = 0;
  let index = 0;
  const end = points.length - 1;
  for (let i = 1; i < end; i += 1) {
    const d = perpendicularDistance(points[i]!, points[0]!, points[end]!);
    if (d > maxDist) {
      index = i;
      maxDist = d;
    }
  }
  if (maxDist > tolerance) {
    const left = douglasPeucker(points.slice(0, index + 1), tolerance);
    const right = douglasPeucker(points.slice(index), tolerance);
    return [...left.slice(0, -1), ...right];
  }
  return [points[0]!, points[end]!];
}

function simplifyRing(ring: Array<[number, number]>): Array<[number, number]> {
  if (ring.length <= 8) {
    return ring.map(([lon, lat]) => [
      Number(lon.toFixed(4)),
      Number(lat.toFixed(4)),
    ]);
  }
  const simplified = douglasPeucker(ring, 0.0012);
  const safeRing = simplified.length >= 4 ? simplified : ring;
  return safeRing.map(([lon, lat]) => [
    Number(lon.toFixed(4)),
    Number(lat.toFixed(4)),
  ]);
}

function simplifyCoords(coords: unknown, depth: number): unknown {
  if (!Array.isArray(coords)) return coords;
  if (depth === 1 && Array.isArray(coords[0]) && typeof coords[0][0] === "number") {
    return simplifyRing(coords as Array<[number, number]>);
  }
  return coords.map((c) => simplifyCoords(c, depth + 1));
}

function main() {
  const inputPath = process.argv[2] || "/tmp/tn-raw.geojson";
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Raw GeoJSON not found at ${inputPath}`);
  }

  const raw = JSON.parse(fs.readFileSync(inputPath, "utf8")) as {
    type: string;
    features: RawFeature[];
  };

  const features: GeoPolygonFeature[] = raw.features.map((f) => {
    const rawName = String(
      f.properties.dtname ?? f.properties.dist ?? f.properties.DISTRICT ?? ""
    );
    const district = resolveDistrictFromGeoName(rawName);
    if (!district) {
      throw new Error(`Unmapped district name in GeoJSON: '${rawName}'`);
    }

    return {
      type: "Feature",
      properties: {
        districtId: district.id,
        districtCode: district.districtCode,
        nameEn: district.nameEn,
        nameTa: district.nameTa,
        sourceName: rawName,
        boundaryVersion: "tn-38-datta07-2011c-v1",
      },
      geometry: {
        type: f.geometry.type,
        coordinates: simplifyCoords(
          f.geometry.coordinates,
          f.geometry.type === "Polygon" ? 0 : -1
        ),
      },
    };
  });

  features.sort((a, b) =>
    a.properties.districtCode.localeCompare(b.properties.districtCode)
  );

  const output: TamilNaduGeoJson = {
    type: "FeatureCollection",
    features,
  };

  const report = validateTamilNaduGeoJson(output);
  if (!report.valid) {
    throw new Error(`GeoJSON validation failed: ${report.errors.join("; ")}`);
  }

  const outDir = path.resolve(process.cwd(), "public/geo");
  fs.mkdirSync(outDir, { recursive: true });

  const geoPath = path.join(outDir, "tamil-nadu-districts.geojson");
  const serialized = JSON.stringify(output);
  fs.writeFileSync(geoPath, serialized, "utf8");

  const sha256Checksum = crypto
    .createHash("sha256")
    .update(serialized)
    .digest("hex");

  const manifest: GeoManifest = {
    boundaryVersion: "tn-38-datta07-2011c-v1",
    sourceRepository: "https://github.com/datta07/INDIAN-SHAPEFILES",
    sourceFile: "STATES/TAMIL NADU/TAMIL NADU_DISTRICTS.geojson",
    sourceCommit: "master",
    license: "MIT",
    attribution:
      "Boundary polygons sourced from datta07/INDIAN-SHAPEFILES (MIT License); mapped to MEIPORUL AI internal TN-INT-01..38 identifiers.",
    referenceYear: 2020,
    statisticalYears: "2021-2025 (synthetic)",
    crs: "EPSG:4326 (WGS84)",
    featureCount: report.featureCount,
    sha256Checksum,
    transformationSteps: [
      "Mapped external dtname properties to TN-INT-01..38 via explicit alias table (5 aliases resolved).",
      "Applied Douglas-Peucker ring simplification (0.0012 deg tolerance, preserving >=4-point closed rings) and rounded coordinates to 4 decimal places.",
      "Stripped non-essential shapefile attributes; sorted features by districtCode.",
    ],
  };

  fs.writeFileSync(
    path.join(outDir, "manifest.json"),
    JSON.stringify(manifest, null, 2) + "\n",
    "utf8"
  );

  console.log(
    `Prepared public/geo/tamil-nadu-districts.geojson (${features.length} features, ${(serialized.length / 1024).toFixed(1)} KB, sha256:${sha256Checksum.slice(0, 12)})`
  );
}

main();
