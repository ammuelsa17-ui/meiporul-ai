import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing/LandingPage";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getDictionary, isValidLocale } from "@/lib/i18n";
import { getDashboardOverview } from "@/lib/services/analytics-service";

export default async function LocalizedLandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const repo = createStatisticsRepository();
  const overview = await getDashboardOverview(repo, { year: 2024, locale });

  return (
    <LandingPage
      locale={locale}
      dict={dict}
      overview={{
        datasetVersion: overview.datasetVersion,
        totalCases: overview.statewide.totalRegisteredCases,
        statewideRate: overview.statewide.ratePerLakh,
        includedDistricts: overview.statewide.includedDistrictIds.length,
        expectedDistricts: overview.statewide.expectedDistrictCount,
      }}
    />
  );
}
