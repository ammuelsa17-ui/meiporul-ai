import { notFound } from "next/navigation";
import { SettingsClient } from "@/components/settings/SettingsClient";
import { AppShell } from "@/components/shell/AppShell";
import { getDictionary, isValidLocale } from "@/lib/i18n";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <AppShell locale={locale} dict={dict} pageTitle={dict.settings.title}>
      <SettingsClient locale={locale} dict={dict} />
    </AppShell>
  );
}
