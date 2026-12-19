import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldAlert } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { InteractiveReversalDemo } from "@/components/landing/InteractiveReversalDemo";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { LanguageSwitcher, ThemeToggle } from "@/components/ui/Controls";
import { DemoBanner, MetricCard } from "@/components/ui/DataDisplay";
import { roundForPresentation } from "@/lib/analytics/rates";
import { formatLocalizedNumber, type Dictionary } from "@/lib/i18n";
import type { Locale } from "@/types/domain";

export interface LandingOverviewSummary {
  datasetVersion: string;
  totalCases: number;
  statewideRate: number | null;
  includedDistricts: number;
  expectedDistricts: number;
}

export function LandingPage({
  locale,
  dict,
  overview,
}: {
  locale: Locale;
  dict: Dictionary;
  overview: LandingOverviewSummary;
}) {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-[var(--action-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {dict.common.skipToContent}
      </a>

      <DemoBanner
        label={dict.common.demoBadge}
        datasetVersion={overview.datasetVersion}
      />

      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href={`/${locale}`}>
            <BrandLogo subtitle={dict.common.tagline} />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 text-sm font-medium text-[var(--text-secondary)] md:flex"
          >
            <a href="#overview" className="hover:text-[var(--action-primary)]">
              {dict.nav.landingLinks.overview}
            </a>
            <a href="#interactive-demo" className="hover:text-[var(--action-primary)]">
              {dict.nav.landingLinks.demo}
            </a>
            <a href="#how-it-works" className="hover:text-[var(--action-primary)]">
              {dict.nav.landingLinks.howItWorks}
            </a>
            <Link
              href={`/${locale}/methodology`}
              className="hover:text-[var(--action-primary)]"
            >
              {dict.nav.landingLinks.methodology}
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher
              locale={locale}
              label={dict.common.languageLabel}
              switchLabel={
                locale === "en"
                  ? dict.common.switchToTamil
                  : dict.common.switchToEnglish
              }
            />
            <ThemeToggle
              lightLabel={dict.common.themeLight}
              darkLabel={dict.common.themeDark}
            />
            <Link
              href={`/${locale}/dashboard`}
              className="hidden h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--action-primary)] px-3.5 text-xs font-semibold text-[var(--text-on-primary)] transition-colors hover:bg-[var(--action-primary-hover)] sm:inline-flex"
            >
              <span>{dict.common.explorePlatform}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        {/* Hero Section */}
        <section
          id="overview"
          className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-14 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <Badge variant="teal">{dict.landing.heroEyebrow}</Badge>
                <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl sm:leading-tight">
                  {dict.landing.heroTitle}
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                  {dict.landing.heroSubtitle}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/${locale}/dashboard`}
                    className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--action-primary)] px-5 text-sm font-semibold text-[var(--text-on-primary)] transition-colors hover:bg-[var(--action-primary-hover)]"
                  >
                    <span>{dict.landing.heroPrimaryCta}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href={`/${locale}/methodology`}
                    className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
                  >
                    <span>{dict.landing.heroSecondaryCta}</span>
                  </Link>
                </div>

                <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-[var(--text-muted)]">
                  <ShieldAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-amber)]"
                    aria-hidden="true"
                  />
                  <span>{dict.landing.heroDisclosure}</span>
                </p>
              </div>

              <div className="space-y-4 lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {dict.landing.liveOverviewTitle}
                </p>
                <MetricCard
                  label={dict.landing.liveOverviewCases}
                  value={formatLocalizedNumber(overview.totalCases, locale, 0)}
                  badge={dict.common.demoShort}
                />
                <MetricCard
                  label={dict.landing.liveOverviewRate}
                  value={formatLocalizedNumber(
                    roundForPresentation(overview.statewideRate, 2),
                    locale,
                    2
                  )}
                  unit={dict.landing.perLakhUnit}
                />
                <MetricCard
                  label={dict.landing.liveOverviewCoverage}
                  value={`${overview.includedDistricts}/${overview.expectedDistricts}`}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Ranking Reversal Demonstration */}
        <section id="interactive-demo" className="py-14 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="mb-8 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {dict.landing.demoSectionTitle}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {dict.landing.demoSectionSubtitle}
              </p>
            </div>
            <InteractiveReversalDemo locale={locale} dict={dict} />
          </div>
        </section>

        {/* Why Crime Numbers Mislead */}
        <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {dict.landing.problemTitle}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {dict.landing.problemSubtitle}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {dict.landing.problems.map((item) => (
                <Card key={item.title}>
                  <CardHeader>
                    <CardTitle>{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.body}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Platform Capabilities */}
        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {dict.landing.capabilitiesTitle}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {dict.landing.capabilitiesSubtitle}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {dict.landing.capabilities.map((cap) => (
                <Card key={cap.title}>
                  <CardHeader className="flex flex-row items-center justify-between gap-2">
                    <CardTitle>{cap.title}</CardTitle>
                    <Badge variant={cap.status === "Active" || cap.status === "செயல்பாட்டில்" ? "teal" : "outline"}>
                      {cap.status}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {cap.body}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Pipeline */}
        <section
          id="how-it-works"
          className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] py-14 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {dict.landing.pipelineTitle}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {dict.landing.pipelineSubtitle}
              </p>
            </div>
            <ol
              aria-label={dict.landing.pipelineTitle}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
            >
              {dict.landing.pipelineSteps.map((step) => (
                <li
                  key={step.step}
                  className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                >
                  <span className="tabular-nums font-mono text-xs font-bold text-[var(--action-primary)]">
                    {step.step}
                  </span>
                  <h3 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    {step.desc}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Responsible AI & Privacy */}
        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <Card>
              <CardHeader>
                <CardTitle>{dict.landing.responsibleTitle}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {dict.landing.responsiblePoints.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--action-primary)]"
                        aria-hidden="true"
                      />
                      <span className="text-[var(--text-secondary)]">{pt}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:px-6">
          <p>{dict.landing.footerNotice}</p>
          <div className="flex flex-wrap items-center gap-4 font-medium">
            <Link href={`/${locale}/methodology`} className="hover:text-[var(--action-primary)]">
              {dict.landing.footerLinks.methodology}
            </Link>
            <Link href={`/${locale}/privacy`} className="hover:text-[var(--action-primary)]">
              {dict.landing.footerLinks.privacy}
            </Link>
            <Link href={`/${locale}/terms`} className="hover:text-[var(--action-primary)]">
              {dict.landing.footerLinks.terms}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
