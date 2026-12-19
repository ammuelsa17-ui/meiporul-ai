import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { compareDistricts } from "@/lib/comparison";
import { explainDistrictComparison } from "@/lib/explanations";
import {
  formatLocalizedNumber,
  getDictionary,
  isValidLocale,
  SUPPORTED_LOCALES,
} from "@/lib/i18n";
import { ALL_LOCALIZED_SLUGS, APP_NAV_GROUPS } from "@/lib/navigation";

function collectLeafKeys(obj: unknown, prefix = ""): string[] {
  if (obj === null || typeof obj !== "object") {
    return [prefix];
  }
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) =>
      collectLeafKeys(item, `${prefix}[${idx}]`)
    );
  }
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    collectLeafKeys(v, prefix ? `${prefix}.${k}` : k)
  );
}

describe("Phase 4 Localization, Route Integrity & Interactive Demo", () => {
  it("validates supported locales and rejects unsupported locales", () => {
    expect(SUPPORTED_LOCALES).toEqual(["en", "ta"]);
    expect(isValidLocale("en")).toBe(true);
    expect(isValidLocale("ta")).toBe(true);
    expect(isValidLocale("fr")).toBe(false);
    expect(isValidLocale("")).toBe(false);
  });

  it("maintains 100% key parity between English and Tamil dictionaries", () => {
    const en = getDictionary("en");
    const ta = getDictionary("ta");

    const enKeys = collectLeafKeys(en);
    const taKeys = collectLeafKeys(ta);

    expect(taKeys).toEqual(enKeys);
  });

  it("formats missing numbers explicitly rather than coercing to zero", () => {
    expect(formatLocalizedNumber(null, "en")).toBe("Unavailable");
    expect(formatLocalizedNumber(null, "ta")).toBe("கிடைக்கவில்லை");
    expect(formatLocalizedNumber(0, "en")).toBe("0");
  });

  it("verifies all 15 localized route files and sidebar navigation slugs exist", () => {
    expect(ALL_LOCALIZED_SLUGS).toHaveLength(15);

    const appLocaleDir = path.resolve(process.cwd(), "src/app/[locale]");
    for (const slug of ALL_LOCALIZED_SLUGS) {
      const pagePath = slug
        ? path.join(appLocaleDir, slug, "page.tsx")
        : path.join(appLocaleDir, "page.tsx");
      expect(fs.existsSync(pagePath)).toBe(true);
    }

    const validSlugs = new Set<string>(ALL_LOCALIZED_SLUGS);
    for (const group of APP_NAV_GROUPS) {
      for (const item of group.items) {
        expect(validSlugs.has(item.slug)).toBe(true);
      }
    }
  });

  it("updates interactive reversal demonstration dynamically across EN and TA", () => {
    const base = {
      districtId: "10000000-0000-4000-8000-000000000001",
      districtCode: "FICTIONAL-A",
      nameEn: "District A",
      nameTa: "மாவட்டம் A",
      boundaryVersion: "v1",
      datasetVersion: "curated-fixture-v1",
      year: 2024,
      categoryId: "ALL" as const,
      sourceRecordIds: ["a"],
      isCompleteCoverage: true,
    };
    const other = {
      ...base,
      districtId: "10000000-0000-4000-8000-000000000002",
      districtCode: "FICTIONAL-B",
      nameEn: "District B",
      nameTa: "மாவட்டம் B",
      sourceRecordIds: ["b"],
    };

    const reversal = compareDistricts({
      districtA: { ...base, registeredCases: 12000, population: 4000000 },
      districtB: { ...other, registeredCases: 6000, population: 1000000 },
    });
    expect(reversal.reversal.reversalDetected).toBe(true);
    expect(explainDistrictComparison("ta", reversal).summary).toContain(
      "தரவரிசை மாற்றம்"
    );

    const noReversal = compareDistricts({
      districtA: { ...base, registeredCases: 12000, population: 1000000 },
      districtB: { ...other, registeredCases: 6000, population: 4000000 },
    });
    expect(noReversal.reversal.reversalDetected).toBe(false);
  });
});
