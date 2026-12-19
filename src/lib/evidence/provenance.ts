import crypto from "node:crypto";

export const SYNTHETIC_PROVENANCE_NOTE =
  "Generated from MEIPORUL AI synthetic demonstration dataset; not derived from actual police or government crime records.";

export const STANDARD_INTERPRETATION_LIMITATIONS: readonly string[] = [
  "Figures are 100% synthetic demonstration data and do not reflect real-world district safety.",
  "Registered crime counts reflect reporting and registration activity, not total actual incidence or regional safety.",
  "Direct raw-count comparisons between districts with different populations can be misleading without per-lakh normalization.",
];

function canonicalize(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalize(v)).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
    a.localeCompare(b)
  );
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${canonicalize(v)}`)
    .join(",")}}`;
}

export function buildDeterministicEvidenceId(payload: {
  datasetVersion: string;
  formulaId: string;
  districtIds: readonly string[];
  categoryId: string;
  years: readonly number[];
  metricName: string;
  calculationInputs: Record<string, number | string | null>;
}): string {
  const normalized = {
    datasetVersion: payload.datasetVersion,
    formulaId: payload.formulaId,
    districtIds: [...payload.districtIds].sort(),
    categoryId: payload.categoryId,
    years: [...payload.years].sort((a, b) => a - b),
    metricName: payload.metricName,
    calculationInputs: payload.calculationInputs,
  };
  const hash = crypto
    .createHash("sha256")
    .update(canonicalize(normalized))
    .digest("hex")
    .slice(0, 16);
  return `ev_${hash}`;
}
