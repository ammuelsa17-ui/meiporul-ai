import { notFound } from "next/navigation";
import { AdminClient } from "@/components/admin/AdminClient";
import { AppShell } from "@/components/shell/AppShell";
import { getDictionary, isValidLocale } from "@/lib/i18n";

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <AppShell locale={locale} dict={dict} pageTitle={dict.admin.title}>
      <AdminClient locale={locale} dict={dict} />
    </AppShell>
  );
}
