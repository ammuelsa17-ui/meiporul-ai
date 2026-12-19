import { notFound } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { PhasePlaceholder } from "@/components/shell/PhasePlaceholder";
import { getDictionary, isValidLocale, type Dictionary } from "@/lib/i18n";

export async function renderScheduledModulePage(
  params: Promise<{ locale: string }>,
  navKey: keyof Dictionary["nav"]["items"],
  scheduledPhase: string
) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const title = dict.nav.items[navKey];

  return (
    <AppShell locale={locale} dict={dict} pageTitle={title}>
      <PhasePlaceholder
        locale={locale}
        dict={dict}
        moduleTitle={title}
        scheduledPhase={scheduledPhase}
      />
    </AppShell>
  );
}
