/**
 * Formula-injection-safe CSV serializer (RFC 4180 + OWASP CSV Injection mitigation).
 * Any cell beginning with =, +, -, @, tab (\t), or carriage return (\r)
 * (even after leading whitespace) is prefixed with a single quote (').
 */
const FORMULA_TRIGGER_REGEX = /^[\s]*[=+\-@\t\r]/;

export function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return "Unavailable";
  }
  const str = String(value);
  const neutralized = FORMULA_TRIGGER_REGEX.test(str) ? `'${str}` : str;
  if (
    neutralized.includes(",") ||
    neutralized.includes('"') ||
    neutralized.includes("\n") ||
    neutralized.includes("\r")
  ) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function serializeToSafeCsv(params: {
  metadataRows: Array<[string, string]>;
  headers: readonly string[];
  rows: ReadonlyArray<ReadonlyArray<string | number | boolean | null | undefined>>;
}): string {
  const lines: string[] = [];

  for (const [key, val] of params.metadataRows) {
    lines.push(`${sanitizeCsvCell(key)},${sanitizeCsvCell(val)}`);
  }
  if (params.metadataRows.length > 0) {
    lines.push("");
  }

  lines.push(params.headers.map((h) => sanitizeCsvCell(h)).join(","));
  for (const row of params.rows) {
    lines.push(row.map((cell) => sanitizeCsvCell(cell)).join(","));
  }

  return lines.join("\r\n") + "\r\n";
}
