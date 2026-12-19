import { notFound } from "next/navigation";
import { DemoClient } from "@/components/demo/DemoClient";
import { AppShell } from "@/components/shell/AppShell";
import { getDictionary, isValidLocale } from "@/lib/i18n";

export default async function DemoPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <AppShell locale={locale} dict={dict} pageTitle={dict.demoAuth.title}>
      <DemoClient locale={locale} dict={dict} />
    </AppShell>
  );
}
