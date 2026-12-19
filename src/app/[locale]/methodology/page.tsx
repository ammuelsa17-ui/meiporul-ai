import { notFound } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/shell/AppShell";
import { Badge } from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { WarningPanel } from "@/components/ui/DataDisplay";
import { createStatisticsRepository } from "@/lib/database/factory";
import { formatLocalizedNumber, getDictionary, isValidLocale } from "@/lib/i18n";
import geoManifest from "../../../../public/geo/manifest.json";

export default async function MethodologyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const isTa = locale === "ta";
  const repo = createStatisticsRepository();
  const dataset = await repo.getActiveDataset();
  const [districts, categories, qualityIssues] = await Promise.all([
    repo.getDistricts(),
    repo.getCategories(),
    repo.getDataQualityIssues(dataset.id),
  ]);

  const formulas = isTa
    ? [
        {
          name: "லட்சம் மக்களுக்கான குற்ற விகிதம் (Crime Rate per Lakh)",
          formula: "(பதிவு செய்யப்பட்ட வழக்குகள் / மக்கள் தொகை) × 100,000",
          note: "மக்கள் தொகை இல்லாதபோது அல்லது ≤ 0 ஆக இருக்கும்போது விகிதம் 'கிடைக்கவில்லை' எனக் காட்டப்படும்.",
        },
        {
          name: "மாநில அளவிலான எடையிடப்பட்ட விகிதம் (Statewide Weighted Rate)",
          formula: "(பொருந்தும் மொத்த வழக்குகள் / பொருந்தும் மொத்த மக்கள் தொகை) × 100,000",
          note: "மாவட்ட விகிதங்களின் சாதாரண சராசரி ஒருபோதும் கணக்கிடப்படாது; பல வகைகளைச் சேர்க்கும்போது மக்கள் தொகை இருமுறை எண்ணப்படாது.",
        },
        {
          name: "ஆண்டுக்கு ஆண்டு மாற்றம் (Year-over-Year % Change)",
          formula: "((நடப்பு மதிப்பு − முந்தைய மதிப்பு) / முந்தைய மதிப்பு) × 100",
          note: "முந்தைய ஆண்டு மதிப்பு 0 அல்லது இல்லாதபோது சதவீத மாற்றம் 'கிடைக்கவில்லை' எனக் குறிக்கப்படும் (Infinity/NaN தவிர்க்கப்படும்).",
        },
        {
          name: "தரவரிசை தலைகீழ் மாற்றம் (Ranking Reversal Condition)",
          formula:
            "(Cases_A > Cases_B ∧ Rate_A < Rate_B) ∨ (Cases_B > Cases_A ∧ Rate_B < Rate_A)",
          note: "மிகத் துல்லியமான குறுக்கு-பெருக்கல் (Cases_A × Pop_B vs Cases_B × Pop_A) மூலம் மிதவைப் புள்ளிப் பிழைகள் தவிர்க்கப்படுகின்றன.",
        },
      ]
    : [
        {
          name: "Crime Rate per Lakh Population",
          formula: "(Registered Cases / Population) × 100,000",
          note: "Returns unavailable when case count or population is missing, or population ≤ 0. Zero cases with positive population yields 0.00.",
        },
        {
          name: "Statewide Population-Weighted Rate",
          formula: "(Σ Applicable Registered Cases / Σ Applicable Population) × 100,000",
          note: "Never uses an unweighted average of district rates, and never double-counts district population across multiple categories.",
        },
        {
          name: "Year-over-Year Percentage Change",
          formula: "((Current Value − Previous Value) / Previous Value) × 100",
          note: "Returns unavailable when the baseline is zero or missing (never returns Infinity or NaN).",
        },
        {
          name: "Ranking Reversal Detection",
          formula:
            "(Cases_A > Cases_B ∧ Rate_A < Rate_B) ∨ (Cases_B > Cases_A ∧ Rate_B < Rate_A)",
          note: "Evaluated internally using exact integer cross-multiplication (Cases_A × Pop_B vs Cases_B × Pop_A) to prevent floating-point drift.",
        },
      ];

  const integrations = isTa
    ? [
        {
          component: "புள்ளிவிவர, ஒப்பீடு & உரிமைகோரல் இயந்திரங்கள்",
          mode: "செயல்பாட்டில் (உள்ளூர் & சர்வர்)",
          badge: "functional" as const,
          detail: "தற்செயலற்ற TypeScript கணக்கீடுகள்; வெளிப்புற API இல்லாமல் இயங்கும்.",
        },
        {
          component: "செயற்கை தரவுத்தொகுப்பு (38 மாவட்டங்கள் × 12 வகைகள் × 5 ஆண்டுகள்)",
          mode: "செயல்பாட்டில் (உள்ளூர் JSON / விதை)",
          badge: "functional" as const,
          detail: "synth-tn-v1.0.0; உண்மையான காவல்துறை தரவு அல்ல.",
        },
        {
          component: "தமிழ்நாடு GIS எல்லை வரைபடம் (GeoJSON)",
          mode: "செயல்பாட்டில் (MIT உரிமம்)",
          badge: "functional" as const,
          detail: "datta07/INDIAN-SHAPEFILES இலிருந்து 38 மாவட்ட எல்லைகள் சரிபார்க்கப்பட்டன.",
        },
        {
          component: "CSV & அச்சு PDF அறிக்கை ஏற்றுமதி",
          mode: "செயல்பாட்டில் (உள்ளூர் & பணியிடம்)",
          badge: "functional" as const,
          detail: "சூத்திர ஊசி (CSV formula-injection) பாதுகாப்புடன்.",
        },
        {
          component: "Google Gemini API / Upstash Redis / Supabase PostgreSQL",
          mode: "விருப்பத்தேர்வு (சூழல் மாறிகள்)",
          badge: "optional" as const,
          detail: "சூழல் சான்றுகள் இல்லாதபோது பாதுகாப்பான உள்ளூர் மாற்று இயங்கும்.",
        },
        {
          component: "மின்னஞ்சல், SMS, Push அறிவிப்புகள் & அரசு தரவுத்தளம்",
          mode: "உருவகப்படுத்தப்பட்டது மட்டும்",
          badge: "simulated" as const,
          detail: "வெளிப்புறச் செய்திகள் எதுவும் அனுப்பப்படாது; உண்மையான காவல்துறை அமைப்புகளுடன் இணைப்பு இல்லை.",
        },
      ]
    : [
        {
          component: "Analytics, Validation, Comparison & Claim Engines",
          mode: "Functional (Deterministic)",
          badge: "functional" as const,
          detail: "Pure TypeScript computation running locally without external AI or DB credentials.",
        },
        {
          component: "Synthetic Dataset (38 Districts × 12 Categories × 5 Years)",
          mode: "Functional (Bundled Synthetic)",
          badge: "functional" as const,
          detail: "Version synth-tn-v1.0.0; independently seeded, not real crime statistics.",
        },
        {
          component: "Tamil Nadu GIS Boundaries (GeoJSON + Leaflet)",
          mode: "Functional (MIT Licensed)",
          badge: "functional" as const,
          detail: "38 districts mapped to TN-INT-01..38 with verified topology and checksum.",
        },
        {
          component: "Formula-Safe CSV & Print-Friendly PDF Reports",
          mode: "Functional (Phase 9)",
          badge: "functional" as const,
          detail: "Neutralizes leading =, +, -, @, tab, and CR characters before CSV serialization.",
        },
        {
          component: "Google Gemini API / Upstash Redis / Supabase PostgreSQL",
          mode: "Optional (Env-Configured)",
          badge: "optional" as const,
          detail: "Gracefully falls back to deterministic local engines and in-memory demo store when credentials are absent.",
        },
        {
          component: "Email, SMS, Push Delivery & Live Police Databases",
          mode: "Simulated / Never Connected",
          badge: "simulated" as const,
          detail: "All external notifications are in-app previews only; no live government or police DB connections exist.",
        },
      ];

  return (
    <AppShell
      locale={locale}
      dict={dict}
      pageTitle={dict.transparencyPage.title}
      datasetVersion={dataset.version}
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {dict.transparencyPage.title}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {dict.transparencyPage.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="amber">{dataset.version}</Badge>
            <Link
              href={`/${locale}/reports`}
              className="text-xs font-semibold text-[var(--action-primary)] hover:underline"
            >
              {dict.reportsPage.title}
            </Link>
          </div>
        </div>

        <WarningPanel
          severity="info"
          title={dict.common.demoBadge}
          message={dict.landing.heroDisclosure}
        />

        {/* 1. Synthetic Dataset Methodology */}
        <Card>
          <CardHeader>
            <CardTitle>{dict.transparencyPage.methodologyTitle}</CardTitle>
            <CardDescription>
              {dataset.version} · {districts.length}{" "}
              {isTa ? "மாவட்டங்கள்" : "Districts"} · {categories.length}{" "}
              {isTa ? "வகைகள்" : "Categories"} · 2021–2025
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[var(--text-secondary)]">
            <p>{dict.transparencyPage.methodologyBody}</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                <div className="text-xs font-medium text-[var(--text-muted)]">
                  {isTa ? "மாவட்டங்கள்" : "District Coverage"}
                </div>
                <div className="mt-1 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                  {formatLocalizedNumber(districts.length, locale)}
                </div>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                <div className="text-xs font-medium text-[var(--text-muted)]">
                  {isTa ? "குற்ற வகைகள்" : "Mutual-Exclusion Categories"}
                </div>
                <div className="mt-1 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                  {formatLocalizedNumber(categories.length, locale)}
                </div>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                <div className="text-xs font-medium text-[var(--text-muted)]">
                  {isTa ? "தரவுத் தரம்" : "Documented Quality Issues"}
                </div>
                <div className="mt-1 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                  {formatLocalizedNumber(qualityIssues.length, locale)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Authoritative Statistical Formulas */}
        <Card>
          <CardHeader>
            <CardTitle>{dict.transparencyPage.formulasTitle}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {formulas.map((item) => (
              <div
                key={item.name}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] p-4"
              >
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {item.name}
                </h3>
                <p className="mt-1.5 rounded bg-[var(--bg-subtle)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]">
                  {item.formula}
                </p>
                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  {item.note}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* 3. Active Data Quality Checks */}
        <Card>
          <CardHeader>
            <CardTitle>{dict.transparencyPage.qualityTitle}</CardTitle>
            <CardDescription>
              {isTa
                ? "செயற்கை தரவுத்தொகுப்பில் வேண்டுமென்றே சேர்க்கப்பட்ட வெளிப்படையான தரவு இடைவெளிகள்."
                : "Explicitly tracked missing records and missing population entries in the synthetic dataset."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {qualityIssues.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">
                {isTa
                  ? "செயலில் உள்ள தரவுத் தர சிக்கல்கள் எதுவும் இல்லை."
                  : "No active data quality issues recorded."}
              </p>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-label={dict.transparencyPage.qualityTitle}
                className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-default)] text-[var(--text-muted)]">
                      <th className="py-2 pr-3 font-semibold">
                        {isTa ? "குறியீடு" : "Issue Code"}
                      </th>
                      <th className="py-2 pr-3 font-semibold">
                        {isTa ? "தீவிரம்" : "Severity"}
                      </th>
                      <th className="py-2 pr-3 font-semibold">
                        {isTa ? "மாவட்டம் / ஆண்டு" : "Scope"}
                      </th>
                      <th className="py-2 font-semibold">
                        {isTa ? "விவரம்" : "Description"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {qualityIssues.map((issue) => (
                      <tr key={issue.id}>
                        <td className="py-2 pr-3 font-mono font-semibold text-[var(--text-primary)]">
                          {issue.issueType}
                        </td>
                        <td className="py-2 pr-3">
                          <Badge
                            variant={
                              issue.severity === "error" ? "amber" : "teal"
                            }
                          >
                            {issue.severity}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3 font-mono text-[var(--text-secondary)]">
                          {issue.affectedRecordReference}
                        </td>
                        <td className="py-2 text-[var(--text-secondary)]">
                          {issue.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 4. Geographic Data License & Attribution */}
        <Card>
          <CardHeader>
            <CardTitle>{dict.transparencyPage.geoTitle}</CardTitle>
            <CardDescription>
              {geoManifest.boundaryVersion} · {geoManifest.crs}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-[var(--text-secondary)]">
            <p>
              <strong className="text-[var(--text-primary)]">
                {isTa ? "மூலம்:" : "Source:"}
              </strong>{" "}
              {geoManifest.sourceRepository} ({geoManifest.sourceFile})
            </p>
            <p>
              <strong className="text-[var(--text-primary)]">
                {isTa ? "உரிமம்:" : "License:"}
              </strong>{" "}
              {geoManifest.license}
            </p>
            <p>
              <strong className="text-[var(--text-primary)]">
                {isTa ? "கூற்றுரிமை:" : "Attribution:"}
              </strong>{" "}
              {geoManifest.attribution}
            </p>
            <p>
              <strong className="text-[var(--text-primary)]">
                {isTa ? "குறிப்பு ஆண்டு vs தரவு ஆண்டுகள்:" : "Reference vs Statistical Years:"}
              </strong>{" "}
              {geoManifest.referenceYear} vs {geoManifest.statisticalYears}
            </p>
            <p className="font-mono break-all">
              <strong className="font-sans text-[var(--text-primary)]">
                SHA-256:
              </strong>{" "}
              {geoManifest.sha256Checksum}
            </p>
          </CardContent>
        </Card>

        {/* 5. Government Publication References (Research Context Only) */}
        <Card>
          <CardHeader>
            <CardTitle>{dict.transparencyPage.referencesTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[var(--text-secondary)]">
            <p className="font-medium text-[var(--text-primary)]">
              {dict.transparencyPage.referencesNote}
            </p>
            <ul className="list-disc space-y-1.5 pl-5 text-xs">
              <li>
                <strong>NCRB — Crime in India 2022</strong>:{" "}
                {isTa
                  ? "குற்ற வகைப்பாடு கட்டமைப்பு மற்றும் மக்கள் தொகைக்கு ஏற்ப விகிதங்களை (Rate per Lakh) இயல்பாக்கும் முறைமைக்கான ஆராய்ச்சி மேற்கோள் மட்டுமே."
                  : "Referenced strictly for offence-taxonomy structure and population-normalized rate-per-lakh statistical methodology."}
              </li>
              <li>
                <strong>Tamil Nadu Crime Review 2023</strong>:{" "}
                {isTa
                  ? "மாநில அளவிலான மாவட்ட நிர்வாக அமைப்பைப் புரிந்துகொள்வதற்கான ஆராய்ச்சி மேற்கோள் மட்டுமே."
                  : "Referenced strictly for district-level administrative reporting structure context."}
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* 6. Real Functional vs Simulated Integrations */}
        <Card>
          <CardHeader>
            <CardTitle>{dict.transparencyPage.integrationsTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              tabIndex={0}
              role="region"
              aria-label={dict.transparencyPage.integrationsTitle}
              className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-default)] text-[var(--text-muted)]">
                    <th className="py-2 pr-3 font-semibold">
                      {isTa ? "கூறு" : "Component"}
                    </th>
                    <th className="py-2 pr-3 font-semibold">
                      {isTa ? "நிலை" : "Status"}
                    </th>
                    <th className="py-2 font-semibold">
                      {isTa ? "விளக்கம்" : "Details"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {integrations.map((row) => (
                    <tr key={row.component}>
                      <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">
                        {row.component}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge
                          variant={
                            row.badge === "functional"
                              ? "teal"
                              : row.badge === "optional"
                                ? "outline"
                                : "amber"
                          }
                        >
                          {row.mode}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-[var(--text-secondary)]">
                        {row.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
