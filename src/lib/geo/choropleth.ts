export interface ChoroplethBin {
  index: number;
  label: string;
  color: string;
  min: number;
  max: number;
}

/**
 * Neutral sequential 5-class Teal-Slate-Navy palette.
 * Never uses red/green to imply dangerous/safe districts.
 */
export const SEQUENTIAL_MAP_COLORS = [
  "#E0F2FE",
  "#7DD3FC",
  "#087F8C",
  "#0E4D64",
  "#0B192C",
] as const;

export const MISSING_DATA_FILL_COLOR = "#CBD5E1";

/**
 * Equal-interval 5-bin classification over valid non-null numeric values.
 */
export function buildChoroplethBins(
  values: readonly (number | null)[],
  decimals: number = 1
): ChoroplethBin[] {
  const valid = values.filter(
    (v): v is number => v !== null && Number.isFinite(v)
  );
  if (valid.length === 0) return [];

  const minVal = Math.min(...valid);
  const maxVal = Math.max(...valid);
  const span = maxVal - minVal;

  if (span === 0) {
    return [
      {
        index: 0,
        label: `${minVal.toFixed(decimals)}`,
        color: SEQUENTIAL_MAP_COLORS[2],
        min: minVal,
        max: maxVal,
      },
    ];
  }

  const step = span / SEQUENTIAL_MAP_COLORS.length;
  return SEQUENTIAL_MAP_COLORS.map((color, idx) => {
    const binMin = minVal + idx * step;
    const binMax =
      idx === SEQUENTIAL_MAP_COLORS.length - 1 ? maxVal : minVal + (idx + 1) * step;
    return {
      index: idx,
      label: `${binMin.toFixed(decimals)} – ${binMax.toFixed(decimals)}`,
      color,
      min: binMin,
      max: binMax,
    };
  });
}

export function getChoroplethColor(
  value: number | null,
  bins: readonly ChoroplethBin[]
): string {
  if (value === null || !Number.isFinite(value)) {
    return MISSING_DATA_FILL_COLOR;
  }
  if (bins.length === 0) {
    return MISSING_DATA_FILL_COLOR;
  }
  for (let i = 0; i < bins.length; i += 1) {
    const bin = bins[i]!;
    if (i === bins.length - 1) {
      if (value >= bin.min && value <= bin.max) return bin.color;
    } else if (value >= bin.min && value < bin.max) {
      return bin.color;
    }
  }
  return bins[bins.length - 1]!.color;
}
