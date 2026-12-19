import { TAMIL_NADU_DISTRICTS } from "@/data/districts";
import type { District } from "@/types/domain";

/**
 * Explicit alias map from external GeoJSON `dtname` values to our canonical
 * Tamil Nadu 38-district master list (no runtime fuzzy matching).
 */
export const GEO_DISTRICT_ALIASES: Record<string, string> = {
  kanchipuram: "Kancheepuram",
  "the nilgiris": "Nilgiris",
  sivaganga: "Sivagangai",
  tuticorin: "Thoothukkudi",
  villupuram: "Viluppuram",
};

const districtByLowerEn = new Map<string, District>(
  TAMIL_NADU_DISTRICTS.map((d) => [d.nameEn.toLowerCase(), d])
);

export function resolveDistrictFromGeoName(rawName: string): District | null {
  const normalized = rawName.trim().toLowerCase();
  const canonicalName = GEO_DISTRICT_ALIASES[normalized] ?? rawName.trim();
  return districtByLowerEn.get(canonicalName.toLowerCase()) ?? null;
}
