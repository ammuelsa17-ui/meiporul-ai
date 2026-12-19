"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Save } from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { WarningPanel } from "@/components/ui/DataDisplay";
import { ErrorState, SkeletonLoader } from "@/components/ui/States";
import type { Dictionary } from "@/lib/i18n";
import type { DemoPreferences, Locale } from "@/types/domain";

export function SettingsClient({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const { setTheme } = useTheme();
  const [prefs, setPrefs] = useState<DemoPreferences | null>(null);
  const [unauth, setUnauth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/demo/preferences", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          setUnauth(true);
          return null;
        }
        const json = await res.json();
        return json.data?.preferences ?? null;
      })
      .then((p) => {
        if (p) setPrefs(p);
      })
      .catch(() => setErrorMsg("Failed to load preferences."))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prefs) return;
    setErrorMsg(null);
    setSavedNotice(false);
    try {
      const res = await fetch("/api/v1/demo/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale: prefs.locale,
          theme: prefs.theme,
          defaultYear: prefs.defaultYear,
          defaultMetric: prefs.defaultMetric,
          notificationPreferences: prefs.notificationPreferences,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || "Failed to save preferences.");
      }
      setPrefs(json.data.preferences);
      setTheme(json.data.preferences.theme);
      setSavedNotice(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed.");
    }
  };

  if (loading) return <SkeletonLoader className="h-48 w-full" />;

  if (unauth || !prefs) {
    return (
      <div className="space-y-4">
        <WarningPanel
          severity="info"
          title={dict.demoAuth.signInPromptTitle}
          message={dict.demoAuth.signInPromptBody}
        />
        <Link
          href={`/${locale}/demo`}
          className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-[var(--action-primary)] px-4 text-sm font-semibold text-white"
        >
          {dict.demoAuth.goToDemoAuth}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{dict.settings.title}</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {dict.settings.subtitle}
        </p>
      </div>

      {errorMsg && <ErrorState title="Settings Error" description={errorMsg} />}
      {savedNotice && (
        <WarningPanel
          severity="info"
          title={dict.settings.title}
          message={dict.settings.savedMsg}
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle>{dict.settings.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-locale" className="block text-xs font-medium text-[var(--text-muted)]">
                  {dict.common.languageLabel}
                </label>
                <select
                  id="set-locale"
                  value={prefs.locale}
                  onChange={(e) =>
                    setPrefs({ ...prefs, locale: e.target.value as Locale })
                  }
                  className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
                >
                  <option value="en">English (en)</option>
                  <option value="ta">தமிழ் (ta)</option>
                </select>
              </div>

              <div>
                <label htmlFor="set-theme" className="block text-xs font-medium text-[var(--text-muted)]">
                  Theme
                </label>
                <select
                  id="set-theme"
                  value={prefs.theme}
                  onChange={(e) =>
                    setPrefs({
                      ...prefs,
                      theme: e.target.value as "light" | "dark",
                    })
                  }
                  className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>

              <div>
                <label htmlFor="set-year" className="block text-xs font-medium text-[var(--text-muted)]">
                  {dict.dashboard.filterYear}
                </label>
                <select
                  id="set-year"
                  value={prefs.defaultYear}
                  onChange={(e) =>
                    setPrefs({ ...prefs, defaultYear: Number(e.target.value) })
                  }
                  className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
                >
                  {[2021, 2022, 2023, 2024, 2025].map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="set-metric" className="block text-xs font-medium text-[var(--text-muted)]">
                  {dict.dashboard.filterMetric}
                </label>
                <select
                  id="set-metric"
                  value={prefs.defaultMetric}
                  onChange={(e) =>
                    setPrefs({
                      ...prefs,
                      defaultMetric: e.target.value as "rate" | "cases",
                    })
                  }
                  className="mt-1 h-9 w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-sm"
                >
                  <option value="rate">{dict.dashboard.metricRate}</option>
                  <option value="cases">{dict.dashboard.metricCases}</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
              <p className="font-semibold text-[var(--text-muted)]">
                {dict.notifications.simulatedPreviewsTitle}
              </p>
              <div className="flex flex-wrap gap-4">
                {(["in_app", "email_preview", "sms_preview", "push_preview"] as const).map(
                  (ch) => (
                    <label key={ch} className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={prefs.notificationPreferences[ch]}
                        onChange={(e) =>
                          setPrefs({
                            ...prefs,
                            notificationPreferences: {
                              ...prefs.notificationPreferences,
                              [ch]: e.target.checked,
                            },
                          })
                        }
                        className="h-4 w-4 accent-[var(--action-primary)]"
                      />
                      <span>{ch}</span>
                    </label>
                  )
                )}
              </div>
            </div>

            <Button type="submit" variant="primary">
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{dict.settings.saveBtn}</span>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
