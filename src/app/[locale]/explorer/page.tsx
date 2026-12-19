import { notFound } from "next/navigation";
import { ExplorerClient } from "@/components/explorer/ExplorerClient";
import { AppShell } from "@/components/shell/AppShell";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getDictionary, isValidLocale } from "@/lib/i18n";
import { getGisMetricLayer } from "@/lib/services/analytics-service";

export default async function ExplorerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const repo = createStatisticsRepository();
  const [categories, gisLayer] = await Promise.all([
    repo.getCategories(),
    getGisMetricLayer(repo, { year: 2024, locale }),
  ]);

  return (
    <AppShell
      locale={locale}
      dict={dict}
      pageTitle={dict.explorer.title}
      datasetVersion={gisLayer.datasetVersion}
    >
      <ExplorerClient
        locale={locale}
        dict={dict}
        initialFeatures={gisLayer.features}
        categories={categories}
        datasetVersion={gisLayer.datasetVersion}
      />
    </AppShell>
  );
}
