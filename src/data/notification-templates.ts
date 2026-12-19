import type { NotificationTemplate } from "@/types/domain";

/**
 * Simulated notification templates.
 * External delivery (email, SMS, push) is strictly simulated — no real messages are ever sent.
 * Any preview addresses use reserved RFC 2606 .example domains.
 */
export const NOTIFICATION_TEMPLATES: readonly NotificationTemplate[] = [
  {
    id: "40000000-0000-4000-8000-000000000001",
    channel: "in_app",
    templateCode: "DATASET_UPDATED",
    subjectEn: "[Demo] Synthetic Dataset Version Updated",
    subjectTa: "[மாதிரி] செயற்கை தரவுத்தொகுப்பு பதிப்பு புதுப்பிக்கப்பட்டது",
    templateContentEn:
      "Synthetic dataset {{datasetVersion}} is active in your demo workspace. Figures are fictional and for demonstration only.",
    templateContentTa:
      "செயற்கை தரவுத்தொகுப்பு {{datasetVersion}} உங்கள் மாதிரி பணியிடத்தில் இயக்கத்தில் உள்ளது. இவை கற்பனைத் தரவுகள் மட்டுமே.",
    isSimulated: true,
  },
  {
    id: "40000000-0000-4000-8000-000000000002",
    channel: "email_preview",
    templateCode: "COMPARISON_REVERSAL_DETECTED",
    subjectEn: "[Simulated Email] Ranking Reversal Detected in Saved Comparison",
    subjectTa: "[மாதிரி மின்னஞ்சல்] சேமித்த ஒப்பீட்டில் தரவரிசை மாற்றம் கண்டறியப்பட்டது",
    templateContentEn:
      "To: demo-user@meiporul.example | Your comparison between {{districtA}} and {{districtB}} ({{year}}) shows a raw-count vs. per-lakh ranking reversal.",
    templateContentTa:
      "பெறுநர்: demo-user@meiporul.example | {{districtA}} மற்றும் {{districtB}} ({{year}}) ஒப்பீட்டில் எண்ணிக்கை மற்றும் விகித தரவரிசை மாற்றம் உள்ளது.",
    isSimulated: true,
  },
  {
    id: "40000000-0000-4000-8000-000000000003",
    channel: "sms_preview",
    templateCode: "DATA_QUALITY_WARNING",
    subjectEn: "[Simulated SMS] Data Quality Warning",
    subjectTa: "[மாதிரி குறுஞ்செய்தி] தரவுத் தரம் எச்சரிக்கை",
    templateContentEn:
      "MEIPORUL DEMO SMS (+91-00000-00000): Missing population or incomplete coverage flagged for {{recordRef}}. Not converted to zero.",
    templateContentTa:
      "மெய்ப்பொருள் மாதிரி SMS (+91-00000-00000): {{recordRef}} பதிவில் தரவு குறைபாடு கண்டறியப்பட்டது.",
    isSimulated: true,
  },
  {
    id: "40000000-0000-4000-8000-000000000004",
    channel: "push_preview",
    templateCode: "REPORT_GENERATED",
    subjectEn: "[Simulated Push] Statistical Report Ready",
    subjectTa: "[மாதிரி அறிவிப்பு] புள்ளிவிவர அறிக்கை தயார்",
    templateContentEn:
      "Demo report {{reportTitle}} generated using verified synthetic dataset {{datasetVersion}}.",
    templateContentTa:
      "செயற்கை தரவுத்தொகுப்பு {{datasetVersion}} மூலம் {{reportTitle}} அறிக்கை உருவாக்கப்பட்டது.",
    isSimulated: true,
  },
  {
    id: "40000000-0000-4000-8000-000000000005",
    channel: "in_app",
    templateCode: "DEMO_SYSTEM_MAINTENANCE",
    subjectEn: "[Demo] Scheduled Demo Session Reset Notice",
    subjectTa: "[மாதிரி] மாதிரி அமர்வு மீட்டமைப்பு அறிவிப்பு",
    templateContentEn:
      "Demo workspaces automatically expire after their session window. Export any saved comparisons before resetting.",
    templateContentTa:
      "மாதிரி பணியிடங்கள் குறிப்பிட்ட நேரத்திற்குப் பிறகு தானாகவே காலாவதியாகும். தேவைப்பட்டால் அறிக்கைகளைப் பதிவிறக்கவும்.",
    isSimulated: true,
  },
];
