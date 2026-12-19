import type { RankedDistrictItem } from "@/lib/analytics/types";

export function rankByMetric(
  items: readonly { districtId: string; value: number | null }[],
  order: "desc" | "asc" = "desc"
): RankedDistrictItem[] {
  const valid = items.filter(
    (item): item is { districtId: string; value: number } =>
      item.value !== null && Number.isFinite(item.value)
  );
  const unavailable = items.filter(
    (item) => item.value === null || !Number.isFinite(item.value)
  );

  const sorted = [...valid].sort((a, b) => {
    if (a.value !== b.value) {
      return order === "desc" ? b.value - a.value : a.value - b.value;
    }
    return a.districtId.localeCompare(b.districtId);
  });

  const valueCounts = new Map<number, number>();
  for (const item of sorted) {
    valueCounts.set(item.value, (valueCounts.get(item.value) ?? 0) + 1);
  }

  const ranked: RankedDistrictItem[] = [];
  let currentRank = 1;
  for (let i = 0; i < sorted.length; i += 1) {
    const item = sorted[i]!;
    if (i > 0 && item.value !== sorted[i - 1]!.value) {
      currentRank = i + 1;
    }
    ranked.push({
      rank: currentRank,
      districtId: item.districtId,
      value: item.value,
      isTied: (valueCounts.get(item.value) ?? 0) > 1,
    });
  }

  for (const item of unavailable) {
    ranked.push({
      rank: null,
      districtId: item.districtId,
      value: null,
      isTied: false,
    });
  }

  return ranked;
}
