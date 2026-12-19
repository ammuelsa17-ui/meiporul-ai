"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { Button } from "@/components/ui/Button";
import type { Locale } from "@/types/domain";

export function HtmlLangSync({ locale }: { locale: Locale }) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}

export function LanguageSwitcher({
  locale,
  label,
  switchLabel,
}: {
  locale: Locale;
  label: string;
  switchLabel: string;
}) {
  const pathname = usePathname() || `/${locale}`;
  const targetLocale: Locale = locale === "en" ? "ta" : "en";
  const targetPath = pathname.replace(/^\/(en|ta)(?=\/|$)/, `/${targetLocale}`);

  return (
    <Link
      href={targetPath.startsWith(`/${targetLocale}`) ? targetPath : `/${targetLocale}`}
      aria-label={`${label}: ${switchLabel}`}
      className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
    >
      <Languages className="h-3.5 w-3.5 text-[var(--action-primary)]" aria-hidden="true" />
      <span>{switchLabel}</span>
    </Link>
  );
}

export function ThemeToggle({
  lightLabel,
  darkLabel,
}: {
  lightLabel: string;
  darkLabel: string;
}) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      aria-label={isDark ? lightLabel : darkLabel}
      title={isDark ? lightLabel : darkLabel}
      className="h-9 w-9 p-0"
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-[var(--brand-amber)]" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
      )}
    </Button>
  );
}
