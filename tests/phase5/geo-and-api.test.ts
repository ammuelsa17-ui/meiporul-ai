import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as getDatasets } from "@/app/api/v1/datasets/route";
import { GET as getDistricts } from "@/app/api/v1/districts/route";
import { GET as getDistrictById } from "@/app/api/v1/districts/[id]/route";
import { GET as getHealth } from "@/app/api/v1/health/route";
import { GET as getMap } from "@/app/api/v1/map/route";
import { GET as getOverview } from "@/app/api/v1/overview/route";
import { GET as getTrends } from "@/app/api/v1/trends/route";
import {
  buildChoroplethBins,
  getChoroplethColor,
  MISSING_DATA_FILL_COLOR,
  resolveDistrictFromGeoName,
  validateTamilNaduGeoJson,
  type TamilNaduGeoJson,
} from "@/lib/geo";

describe("Phase 5 GeoJSON, Choropleth & /api/v1/* Endpoints", () => {
  it("validates public/geo/tamil-nadu-districts.geojson has 38 mapped districts", () => {
    const geoPath = path.resolve(
      process.cwd(),
      "public/geo/tamil-nadu-districts.geojson"
    );
    const geojson = JSON.parse(
      fs.readFileSync(geoPath, "utf8")
    ) as TamilNaduGeoJson;
    const report = validateTamilNaduGeoJson(geojson);

    expect(report.valid).toBe(true);
    expect(report.featureCount).toBe(38);
    expect(report.uniqueDistrictCodes).toBe(38);
    expect(report.missingDistrictCodes).toHaveLength(0);
    expect(report.duplicateDistrictCodes).toHaveLength(0);

    expect(resolveDistrictFromGeoName("The Nilgiris")?.districtCode).toBe("TN-INT-18");
    expect(resolveDistrictFromGeoName("Tuticorin")?.districtCode).toBe("TN-INT-30");
  });

  it("classifies choropleth bins and distinguishes missing data from zero", () => {
    const bins = buildChoroplethBins([0, 100, 200, 300, 400, null], 1);
    expect(bins).toHaveLength(5);

    const zeroColor = getChoroplethColor(0, bins);
    const missingColor = getChoroplethColor(null, bins);
    expect(missingColor).toBe(MISSING_DATA_FILL_COLOR);
    expect(zeroColor).not.toBe(missingColor);
  });

  it("serves valid responses across all /api/v1/* endpoints and rejects invalid inputs", async () => {
    const healthRes = await getHealth();
    expect(healthRes.status).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson.status).toBe("ok");

    const dsRes = await getDatasets();
    expect(dsRes.status).toBe(200);

    const distRes = await getDistricts();
    expect(distRes.status).toBe(200);
    const distJson = await distRes.json();
    expect(distJson.data.districts).toHaveLength(38);
    expect(distJson.data.categories).toHaveLength(12);

    const ovRes = await getOverview(
      new NextRequest("http://localhost:3000/api/v1/overview?year=2024")
    );
    expect(ovRes.status).toBe(200);
    const ovJson = await ovRes.json();
    expect(ovJson.meta.isSynthetic).toBe(true);

    const trRes = await getTrends(
      new NextRequest("http://localhost:3000/api/v1/trends")
    );
    expect(trRes.status).toBe(200);

    const mapRes = await getMap(
      new NextRequest("http://localhost:3000/api/v1/map?year=2024")
    );
    expect(mapRes.status).toBe(200);
    const mapJson = await mapRes.json();
    expect(mapJson.data.features).toHaveLength(38);

    const badYearRes = await getOverview(
      new NextRequest("http://localhost:3000/api/v1/overview?year=1999")
    );
    expect(badYearRes.status).toBe(400);

    const missingDistRes = await getDistrictById(
      new NextRequest("http://localhost:3000/api/v1/districts/10000000-0000-4000-8000-000000000099"),
      { params: Promise.resolve({ id: "10000000-0000-4000-8000-000000000099" }) }
    );
    expect(missingDistRes.status).toBe(404);
  });
});
