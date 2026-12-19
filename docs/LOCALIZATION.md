# Localization Architecture — MEIPORUL AI

Location: `src/lib/i18n/`

- **Supported Locales:** `en` (English) and `ta` (Tamil).
- **Structural Parity:** `taDictionary` implements the exact TypeScript `Dictionary` contract exported by `enDictionary`, verified by automated unit tests (`tests/phase4/i18n-and-routes.test.ts`).
- **HTML `lang` Sync:** `HtmlLangSync` updates `document.documentElement.lang` on locale navigation.
- **Statistical Explanations:** Reuses Phase 3's `deterministic-explainer.ts` (`en.ts` / `ta.ts`) so landing demos and workspace views share identical verified bilingual output.
- **Missing Numbers:** `formatLocalizedNumber` renders `"Unavailable"` / `"கிடைக்கவில்லை"` for `null`, never `0`.
