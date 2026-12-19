import type { Locale } from "@/types/domain";

export const SUPPORTED_LOCALES = ["en", "ta"] as const;
export const DEFAULT_LOCALE: Locale = "en";

export function isValidLocale(value: string): value is Locale {
  return value === "en" || value === "ta";
}

export function formatLocalizedNumber(
  value: number | null | undefined,
  locale: Locale,
  maximumFractionDigits: number = 2
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return locale === "ta" ? "கிடைக்கவில்லை" : "Unavailable";
  }
  const intlLocale = locale === "ta" ? "ta-IN" : "en-IN";
  return new Intl.NumberFormat(intlLocale, {
    maximumFractionDigits,
  }).format(value);
}

export function formatLocalizedDate(
  isoString: string,
  locale: Locale
): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const intlLocale = locale === "ta" ? "ta-IN" : "en-IN";
  return new Intl.DateTimeFormat(intlLocale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
