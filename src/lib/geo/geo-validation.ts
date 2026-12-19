import { TAMIL_NADU_DISTRICTS } from "@/data/districts";
import type { TamilNaduGeoJson } from "@/lib/geo/types";

export interface GeoValidationReport {
  valid: boolean;
  featureCount: number;
  uniqueDistrictCodes: number;
  missingDistrictCodes: string[];
  duplicateDistrictCodes: string[];
  errors: string[];
  bbox: [number, number, number, number] | null; // [minLon, minLat, maxLon, maxLat]
}

function collectCoordinates(
  coords: unknown,
  out: Array<[number, number]>
): void {
  if (!Array.isArray(coords)) return;
  if (
    coords.length >= 2 &&
    typeof coords[0] === "number" &&
    typeof coords[1] === "number"
  ) {
    out.push([coords[0], coords[1]]);
    return;
  }
  for (const item of coords) {
    collectCoordinates(item, out);
  }
}

export function validateTamilNaduGeoJson(
  geojson: TamilNaduGeoJson
): GeoValidationReport {
  const errors: string[] = [];

  if (geojson.type !== "FeatureCollection" || !Array.isArray(geojson.features)) {
    return {
      valid: false,
      featureCount: 0,
      uniqueDistrictCodes: 0,
      missingDistrictCodes: TAMIL_NADU_DISTRICTS.map((d) => d.districtCode),
      duplicateDistrictCodes: [],
      errors: ["Root object must be a GeoJSON FeatureCollection with features array."],
      bbox: null,
    };
  }

  const seenCodes = new Set<string>();
  const duplicateCodes = new Set<string>();
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;

  for (let i = 0; i < geojson.features.length; i += 1) {
    const f = geojson.features[i]!;
    if (f.type !== "Feature" || !f.properties || !f.geometry) {
      errors.push(`Feature ${i} is malformed.`);
      continue;
    }

    const code = f.properties.districtCode;
    if (!code) {
      errors.push(`Feature ${i} is missing districtCode.`);
    } else if (seenCodes.has(code)) {
      duplicateCodes.add(code);
      errors.push(`Duplicate districtCode '${code}'.`);
    } else {
      seenCodes.add(code);
    }

    if (
      f.geometry.type !== "Polygon" &&
      f.geometry.type !== "MultiPolygon"
    ) {
      errors.push(
        `Feature ${code || i} has unsupported geometry type '${f.geometry.type}'.`
      );
      continue;
    }

    const pts: Array<[number, number]> = [];
    collectCoordinates(f.geometry.coordinates, pts);
    if (pts.length < 4) {
      errors.push(`Feature ${code || i} has empty or degenerate geometry.`);
      continue;
    }

    for (const [lon, lat] of pts) {
      if (
        !Number.isFinite(lon) ||
        !Number.isFinite(lat) ||
        lon < 75 ||
        lon > 81 ||
        lat < 7 ||
        lat > 14.5
      ) {
        errors.push(
          `Feature ${code || i} has coordinate out of Tamil Nadu extent: [${lon}, ${lat}].`
        );
        break;
      }
      if (lon < minLon) minLon = lon;
      if (lat < minLat) minLat = lat;
      if (lon > maxLon) maxLon = lon;
      if (lat > maxLat) maxLat = lat;
    }
  }

  const expectedCodes = TAMIL_NADU_DISTRICTS.map((d) => d.districtCode);
  const missingDistrictCodes = expectedCodes.filter((c) => !seenCodes.has(c));

  if (geojson.features.length !== 38) {
    errors.push(`Expected 38 features, got ${geojson.features.length}.`);
  }
  if (missingDistrictCodes.length > 0) {
    errors.push(`Missing district codes: ${missingDistrictCodes.join(", ")}`);
  }

  return {
    valid: errors.length === 0,
    featureCount: geojson.features.length,
    uniqueDistrictCodes: seenCodes.size,
    missingDistrictCodes,
    duplicateDistrictCodes: [...duplicateCodes],
    errors,
    bbox: Number.isFinite(minLon) ? [minLon, minLat, maxLon, maxLat] : null,
  };
}
