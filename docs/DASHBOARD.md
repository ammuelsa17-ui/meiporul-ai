# Intelligence Dashboard — MEIPORUL AI

Location: `src/app/[locale]/dashboard/page.tsx`, `src/components/dashboard/`

- **Data Consistency:** All KPIs, historical trend charts (`connectNulls={false}`), category distribution bars, district rankings, data quality counts, and contextual insights are computed by Phase 3 deterministic services (`getDashboardOverview`, `getCategoryBreakdown`, `getHistoricalTrends`, `getGisMetricLayer`).
- **URL Filter Synchronization:** District, Year (`2021`–`2025`), Category, and Metric (`rate` | `cases`) synchronize with URL query parameters and persist across English/Tamil switches.
- **Non-Judgmental Labeling:** Rankings never label districts as "safest" or "most dangerous".
