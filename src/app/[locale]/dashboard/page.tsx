import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { AppShell } from "@/components/shell/AppShell";
import { SkeletonLoader } from "@/components/ui/States";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getDictionary, isValidLocale } from "@/lib/i18n";
import {
  getCategoryBreakdown,
  getDashboardOverview,
  getGisMetricLayer,
  getHistoricalTrends,
} from "@/lib/services/analytics-service";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const repo = createStatisticsRepository();

  const [districts, categories, overview, catBreakdown, trends, gisLayer] =
    await Promise.all([
      repo.getDistricts(),
      repo.getCategories(),
      getDashboardOverview(repo, { year: 2024, locale }),
      getCategoryBreakdown(repo, { year: 2024, locale }),
      getHistoricalTrends(repo, {}),
      getGisMetricLayer(repo, { year: 2024, locale }),
    ]);

  return (
    <AppShell
      locale={locale}
      dict={dict}
      pageTitle={dict.dashboard.title}
      datasetVersion={overview.datasetVersion}
    >
      <Suspense fallback={<SkeletonLoader className="h-96 w-full" />}>
        <DashboardClient
          locale={locale}
          dict={dict}
          initial={{
            datasetVersion: overview.datasetVersion,
            districts,
            categories,
            year: 2024,
            categoryId: "ALL",
            districtId: "ALL",
            totalCases: overview.statewide.totalRegisteredCases,
            applicablePopulation: overview.statewide.totalApplicablePopulation,
            ratePerLakh: overview.statewide.ratePerLakh,
            includedDistricts: overview.statewide.includedDistrictIds.length,
            expectedDistricts: overview.statewide.expectedDistrictCount,
            categoryBreakdown: catBreakdown.categories,
            trends: trends.trend,
            features: gisLayer.features,
            evidence: overview.evidence,
          }}
        />
      </Suspense>
    </AppShell>
  );
}
