import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CompareClient } from "@/components/compare/CompareClient";
import { AppShell } from "@/components/shell/AppShell";
import { SkeletonLoader } from "@/components/ui/States";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getDictionary, isValidLocale } from "@/lib/i18n";
import { getHistoricalTrends } from "@/lib/services/analytics-service";
import { compareDistrictsService } from "@/lib/services/comparison-service";

const DEFAULT_CHENNAI_ID = "10000000-0000-4000-8000-000000000003";
const DEFAULT_KARUR_ID = "10000000-0000-4000-8000-000000000012";

export default async function ComparePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const repo = createStatisticsRepository();

  const [districts, categories, cmpRes, trendA, trendB] = await Promise.all([
    repo.getDistricts(),
    repo.getCategories(),
    compareDistrictsService(repo, {
      districtAId: DEFAULT_CHENNAI_ID,
      districtBId: DEFAULT_KARUR_ID,
      yearA: 2024,
      locale,
    }),
    getHistoricalTrends(repo, { districtId: DEFAULT_CHENNAI_ID }),
    getHistoricalTrends(repo, { districtId: DEFAULT_KARUR_ID }),
  ]);

  return (
    <AppShell
      locale={locale}
      dict={dict}
      pageTitle={dict.compare.title}
      datasetVersion={cmpRes.comparison.datasetVersion}
    >
      <Suspense fallback={<SkeletonLoader className="h-96 w-full" />}>
        <CompareClient
          locale={locale}
          dict={dict}
          initial={{
            districts,
            categories,
            comparison: cmpRes.comparison,
            explanation: cmpRes.explanation,
            trendA: trendA.trend,
            trendB: trendB.trend,
          }}
        />
      </Suspense>
    </AppShell>
  );
}
