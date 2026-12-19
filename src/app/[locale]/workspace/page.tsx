import { notFound } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { WorkspaceClient } from "@/components/workspace/WorkspaceClient";
import { getDictionary, isValidLocale } from "@/lib/i18n";

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <AppShell locale={locale} dict={dict} pageTitle={dict.workspace.title}>
      <WorkspaceClient locale={locale} dict={dict} />
    </AppShell>
  );
}
