export * from "@/lib/i18n/config";
import { enDictionary, type Dictionary } from "@/lib/i18n/dictionaries/en";
import { taDictionary } from "@/lib/i18n/dictionaries/ta";
import type { Locale } from "@/types/domain";

export type { Dictionary };

export function getDictionary(locale: Locale): Dictionary {
  return locale === "ta" ? taDictionary : enDictionary;
}
