import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { SkeletonLoader } from "@/components/ui/States";
import { ValidateClient } from "@/components/validate/ValidateClient";
import { CURATED_CLAIM_FIXTURES } from "@/lib/claims/claim-fixtures";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getDictionary, isValidLocale } from "@/lib/i18n";
import { validateClaimService } from "@/lib/services/claim-service";

export default async function ValidatePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const repo = createStatisticsRepository();

  const [districts, categories, initialClaim] = await Promise.all([
    repo.getDistricts(),
    repo.getCategories(),
    validateClaimService(repo, CURATED_CLAIM_FIXTURES.misleading, locale),
  ]);

  return (
    <AppShell
      locale={locale}
      dict={dict}
      pageTitle={dict.validate.title}
      datasetVersion={initialClaim.result.datasetVersion}
    >
      <Suspense fallback={<SkeletonLoader className="h-96 w-full" />}>
        <ValidateClient
          locale={locale}
          dict={dict}
          districts={districts}
          categories={categories}
          initialResult={initialClaim.result}
          initialExplanation={initialClaim.explanation}
        />
      </Suspense>
    </AppShell>
  );
}
