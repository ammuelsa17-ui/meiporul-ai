import { notFound } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { WarningPanel } from "@/components/ui/DataDisplay";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getDictionary, isValidLocale } from "@/lib/i18n";

export default async function TermsPage({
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

  const sections = isTa
    ? [
        {
          title: "1. செயற்கை டெமோ தரவு மட்டும்",
          body: "synth-tn-v1.0.0 தொகுப்பில் உள்ள அனைத்துக் குற்ற எண்ணிக்கைகளும் மக்கள் தொகை மதிப்புகளும் கல்வி மற்றும் வழிமுறை நிரூபணத்திற்காக உருவாக்கப்பட்ட செயற்கை தரவுகளாகும். இவை உண்மையான மாவட்டப் பாதுகாப்பைக் குறிக்காது.",
        },
        {
          title: "2. தடைசெய்யப்பட்ட விளக்கங்கள்",
          body: "இந்தத் தளத்தின் தரவுகளைக் கொண்டு எந்தவொரு மாவட்டத்தையும் 'பாதுகாப்பானது' அல்லது 'ஆபத்தானது' என முத்திரை குத்தக் கூடாது. தனிநபர் குற்ற-அபாய மதிப்பீடு, முன்கணிப்புக் காவல் (predictive policing) அல்லது கண்காணிப்புக்கு இது பயன்படுத்தப்படாது.",
        },
        {
          title: "3. பொறுப்பான புள்ளிவிவர ஒப்பீடு",
          body: "மக்கள் தொகை வேறுபாடுகள், விடுபட்ட பதிவுகள் மற்றும் வெவ்வேறு அறிக்கைக் காலங்களைக் கருத்தில் கொள்ளாமல் வெறும் எண்ணிக்கைகளை மட்டும் ஒப்பிடுவது தவறான முடிவுகளுக்கு வழிவகுக்கும்.",
        },
        {
          title: "4. புவியியல் உரிமம் மற்றும் திறந்த மூலக் கூற்றுரிமை",
          body: "மாவட்ட எல்லைப் பலகோணங்கள் datta07/INDIAN-SHAPEFILES (MIT உரிமம்) இலிருந்து பெறப்பட்டு TN-INT-01..38 உடன் இணைக்கப்பட்டுள்ளன.",
        },
      ]
    : [
        {
          title: "1. Synthetic Demonstration Data Only",
          body: "All crime counts and population figures in dataset synth-tn-v1.0.0 are deterministically generated synthetic values for civic-intelligence demonstration. They must never be cited as real-world crime statistics.",
        },
        {
          title: "2. Prohibited Interpretations & Non-Surveillance",
          body: "Synthetic metrics must never be used to label Tamil Nadu districts as safe or dangerous. MEIPORUL AI explicitly prohibits predictive policing, individual risk scoring, facial recognition, and surveillance.",
        },
        {
          title: "3. Responsible Statistical Interpretation",
          body: "Registered case counts reflect reported events in the synthetic model and require population normalization, coverage inspection, and period compatibility checks before drawing comparative conclusions.",
        },
        {
          title: "4. Geographic Attribution & Open Licensing",
          body: "District boundary polygons are sourced from datta07/INDIAN-SHAPEFILES under the MIT License and mapped to internal identifiers TN-INT-01..38.",
        },
      ];

  return (
    <AppShell
      locale={locale}
      dict={dict}
      pageTitle={dict.termsPage.title}
      datasetVersion={dataset.version}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {dict.termsPage.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {dict.termsPage.subtitle}
          </p>
        </div>

        <WarningPanel
          severity="warning"
          title={dict.common.demoBadge}
          message={dict.landing.heroDisclosure}
        />

        <div className="grid gap-4 md:grid-cols-2">
          {sections.map((section) => (
            <Card key={section.title}>
              <CardHeader>
                <CardTitle className="text-base">{section.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {section.body}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
