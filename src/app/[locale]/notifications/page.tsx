import { notFound } from "next/navigation";
import { NotificationsClient } from "@/components/notifications/NotificationsClient";
import { AppShell } from "@/components/shell/AppShell";
import { getDictionary, isValidLocale } from "@/lib/i18n";

export default async function NotificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <AppShell locale={locale} dict={dict} pageTitle={dict.notifications.title}>
      <NotificationsClient locale={locale} dict={dict} />
    </AppShell>
  );
}
