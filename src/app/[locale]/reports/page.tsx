import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ReportsClient } from "@/components/reports/ReportsClient";
import { AppShell } from "@/components/shell/AppShell";
import { SkeletonLoader } from "@/components/ui/States";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getDictionary, isValidLocale } from "@/lib/i18n";
import { buildVerifiedStatisticalReport } from "@/lib/reports/report-builder";

export default async function ReportsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const repo = createStatisticsRepository();
  const [districts, categories, initialReport] = await Promise.all([
    repo.getDistricts(),
    repo.getCategories(),
    buildVerifiedStatisticalReport({
      repo,
      scope: "statewide_overview",
      year: 2024,
      locale,
    }),
  ]);

  return (
    <AppShell
      locale={locale}
      dict={dict}
      pageTitle={dict.reportsPage.title}
      datasetVersion={initialReport.datasetVersion}
    >
      <Suspense fallback={<SkeletonLoader className="h-96 w-full" />}>
        <ReportsClient
          locale={locale}
          dict={dict}
          districts={districts}
          categories={categories}
          initialReport={initialReport}
        />
      </Suspense>
    </AppShell>
  );
}
