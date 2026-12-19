import { notFound } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { WarningPanel } from "@/components/ui/DataDisplay";
import { createStatisticsRepository } from "@/lib/database/factory";
import { getDictionary, isValidLocale } from "@/lib/i18n";

export default async function PrivacyPage({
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
          title: "1. தனிப்பட்ட தகவல்கள் எதுவும் சேகரிக்கப்படுவதில்லை",
          body: "MEIPORUL AI பயனர்களின் உண்மையான பெயர்கள், மின்னஞ்சல் முகவரிகள், தொலைபேசி எண்கள், கடவுச்சொற்கள் அல்லது அரசு அடையாள எண்களை ஒருபோதும் கேட்பதில்லை அல்லது சேமிப்பதில்லை.",
        },
        {
          title: "2. தற்காலிக மற்றும் தனிமைப்படுத்தப்பட்ட டெமோ அமர்வுகள்",
          body: "பயனர் அமர்வுகள் பாதுகாப்பான HttpOnly, SameSite=Lax குக்கீகள் மற்றும் ஹாஷ் செய்யப்பட்ட டோக்கன்கள் மூலம் சர்வரில் நிர்வகிக்கப்படுகின்றன. localStorage-இல் அங்கீகாரத் தகவல்கள் சேமிக்கப்படுவதில்லை.",
        },
        {
          title: "3. கண்காணிப்பு அல்லது இருப்பிட சேகரிப்பு இல்லை",
          body: "விளம்பரக் கண்காணிப்பாளர்கள் (ad trackers), மூன்றாம் தரப்பு பகுப்பாய்வுகள் அல்லது பயனர் இருப்பிடத் தரவு எதுவும் இந்தத் தளத்தில் இல்லை.",
        },
        {
          title: "4. AI தனியுரிமைப் பாதுகாப்பு",
          body: "AI Insights தொகுதியில் உள்ளிடப்படும் கேள்விகள் தனிப்பட்ட தகவல்கள் உள்ளதா என முதலில் சோதிக்கப்படுகின்றன. Claim Validator-இல் உள்ளிடப்படும் சரங்கள் எதுவும் பணியிடத்தில் சேமிக்கப்படுவதில்லை.",
        },
        {
          title: "5. உருவகப்படுத்தப்பட்ட அறிவிப்புகள் மட்டுமே",
          body: "மின்னஞ்சல், SMS மற்றும் Push அறிவிப்புகள் அனைத்தும் உள்-செயலி (in-app) முன்னோட்டங்களாக மட்டுமே காட்டப்படுகின்றன; வெளிப்புறத் தொடர்புகள் எதுவும் அனுப்பப்படுவதில்லை.",
        },
      ]
    : [
        {
          title: "1. Zero Personal Information Collection",
          body: "MEIPORUL AI never requests, accepts, or stores real names, email addresses, mobile numbers, passwords, or government identification numbers. All demo personas are strictly fictional.",
        },
        {
          title: "2. Ephemeral, Session-Isolated Demo Workspaces",
          body: "Demo authentication uses cryptographically random opaque session tokens stored as server-side hashes inside HttpOnly, SameSite=Lax cookies. No authentication secrets are stored in localStorage.",
        },
        {
          title: "3. No Advertising Trackers or Location Tracking",
          body: "The platform contains zero advertising cookies, behavioral analytics trackers, or geolocation collection.",
        },
        {
          title: "4. AI Privacy Guard & Bounded Context",
          body: "User inputs to AI Insights pass through a privacy screening guard before any optional Gemini API call. Raw natural-language claim text is never persisted to saved workspaces.",
        },
        {
          title: "5. Simulated Notifications Only",
          body: "Email, SMS, and push notifications are strictly simulated previews using reserved example domains. No external messages are ever transmitted.",
        },
      ];

  return (
    <AppShell
      locale={locale}
      dict={dict}
      pageTitle={dict.privacyPage.title}
      datasetVersion={dataset.version}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {dict.privacyPage.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {dict.privacyPage.subtitle}
          </p>
        </div>

        <WarningPanel
          severity="info"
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
