import { Suspense } from "react";
import { notFound } from "next/navigation";
import { InsightsClient } from "@/components/insights/InsightsClient";
import { AppShell } from "@/components/shell/AppShell";
import { SkeletonLoader } from "@/components/ui/States";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getDictionary, isValidLocale } from "@/lib/i18n";

export default async function InsightsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const repo = createStatisticsRepository();
  const [districts, active] = await Promise.all([
    repo.getDistricts(),
    repo.getActiveDataset(),
  ]);

  return (
    <AppShell
      locale={locale}
      dict={dict}
      pageTitle={dict.insights.title}
      datasetVersion={active.version}
    >
      <Suspense fallback={<SkeletonLoader className="h-96 w-full" />}>
        <InsightsClient
          locale={locale}
          dict={dict}
          districts={districts}
          datasetVersion={active.version}
        />
      </Suspense>
    </AppShell>
  );
}
