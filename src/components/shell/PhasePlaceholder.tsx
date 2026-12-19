import React from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/types/domain";

export function PhasePlaceholder({
  locale,
  dict,
  moduleTitle,
  scheduledPhase,
}: {
  locale: Locale;
  dict: Dictionary;
  moduleTitle: string;
  scheduledPhase: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Clock
            className="h-5 w-5 text-[var(--action-primary)]"
            aria-hidden="true"
          />
          <CardTitle>{moduleTitle}</CardTitle>
        </div>
        <Badge variant="amber">{scheduledPhase}</Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm font-medium text-[var(--text-primary)]">
          {dict.shell.phaseNoticeTitle}
        </p>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          {dict.shell.phaseNoticeBody}
        </p>
        <div className="pt-2">
          <Link
            href={`/${locale}/dashboard`}
            className="inline-flex h-9 items-center rounded-[var(--radius-md)] bg-[var(--action-primary)] px-4 text-xs font-semibold text-[var(--text-on-primary)] hover:bg-[var(--action-primary-hover)]"
          >
            {dict.common.backToOverview}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
