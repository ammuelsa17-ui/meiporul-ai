import { CRIME_CATEGORIES } from "@/data/categories";
import { TAMIL_NADU_DISTRICTS } from "@/data/districts";
import { ValidatedAiIntentSchema } from "@/lib/ai/intent-schema";
import type { AiIntentType, ValidatedAiIntent } from "@/lib/ai/types";
import type { Locale } from "@/types/domain";

const DISTRICT_ALIASES: Record<string, string> = {
  madras: "TN-INT-03",
  kovai: "TN-INT-04",
  trichy: "TN-INT-31",
  tiruchy: "TN-INT-31",
  kanchipuram: "TN-INT-10",
  "the nilgiris": "TN-INT-18",
  nilgiri: "TN-INT-18",
  sivaganga: "TN-INT-24",
  tuticorin: "TN-INT-30",
  villupuram: "TN-INT-37",
  kanyakumari: "TN-INT-11",
};

const CATEGORY_KEYWORDS: Array<{ code: string; keywords: string[] }> = [
  { code: "CAT_MURDER", keywords: ["murder", "homicide", "கொலை"] },
  { code: "CAT_ATTEMPT_MURDER", keywords: ["attempt", "attempted murder", "கொலை முயற்சி"] },
  { code: "CAT_ROBBERY", keywords: ["robbery", "dacoity", "கொள்ளை", "வழிப்பறி"] },
  { code: "CAT_BURGLARY", keywords: ["burglary", "house-breaking", "கன்னக்கோல்"] },
  { code: "CAT_MV_THEFT", keywords: ["motor vehicle", "vehicle theft", "bike theft", "வாகனத் திருட்டு"] },
  { code: "CAT_THEFT", keywords: ["theft", "திருட்டு"] },
  { code: "CAT_ASSAULT", keywords: ["assault", "hurt", "தாக்குதல்"] },
  { code: "CAT_KIDNAPPING", keywords: ["kidnapping", "abduction", "ஆள்கடத்தல்"] },
  { code: "CAT_CYBERCRIME", keywords: ["cyber", "phishing", "online fraud", "சைபர்"] },
  { code: "CAT_FRAUD", keywords: ["fraud", "cheating", "மோசடி"] },
  { code: "CAT_INTIMIDATION", keywords: ["intimidation", "threat", "மிரட்டல்"] },
];

export function extractDistrictIdsFromText(text: string): string[] {
  const lower = text.toLowerCase();
  const matched: Array<{ id: string; pos: number }> = [];
  const seen = new Set<string>();

  for (const d of TAMIL_NADU_DISTRICTS) {
    const posEn = lower.indexOf(d.nameEn.toLowerCase());
    const posTa = text.indexOf(d.nameTa);
    const pos = posEn >= 0 ? posEn : posTa;
    if (pos >= 0 && !seen.has(d.id)) {
      seen.add(d.id);
      matched.push({ id: d.id, pos });
    }
  }

  for (const [alias, code] of Object.entries(DISTRICT_ALIASES)) {
    const pos = lower.indexOf(alias);
    if (pos >= 0) {
      const dist = TAMIL_NADU_DISTRICTS.find((d) => d.districtCode === code);
      if (dist && !seen.has(dist.id)) {
        seen.add(dist.id);
        matched.push({ id: dist.id, pos });
      }
    }
  }

  matched.sort((a, b) => a.pos - b.pos);
  return matched.slice(0, 2).map((m) => m.id);
}

export function extractCategoryIdFromText(text: string): string | "ALL" {
  const lower = text.toLowerCase();
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.keywords.some((kw) => lower.includes(kw) || text.includes(kw))) {
      const cat = CRIME_CATEGORIES.find((c) => c.categoryCode === entry.code);
      if (cat) return cat.id;
    }
  }
  return "ALL";
}

export function extractYearsFromText(text: string): {
  years: number[];
  hasInvalidYear: boolean;
} {
  const matches = text.match(/\b(19\d{2}|20\d{2})\b/g) ?? [];
  const nums = matches.map(Number);
  const valid = nums.filter((y) => y >= 2021 && y <= 2025);
  const hasInvalidYear = nums.some((y) => y < 2021 || y > 2025);
  return { years: Array.from(new Set(valid)).slice(0, 2), hasInvalidYear };
}

export function extractStatisticalIntent(params: {
  question: string;
  locale: Locale;
  context?: {
    districtIds?: string[];
    categoryId?: string | "ALL";
    year?: number;
  };
}): ValidatedAiIntent {
  const { question, locale, context } = params;
  const lower = question.toLowerCase();

  const extractedDistricts = extractDistrictIdsFromText(question);
  const districtIds =
    extractedDistricts.length > 0
      ? extractedDistricts
      : context?.districtIds ?? [];

  const extractedCategory = extractCategoryIdFromText(question);
  const categoryId =
    extractedCategory !== "ALL"
      ? extractedCategory
      : context?.categoryId ?? "ALL";

  const { years, hasInvalidYear } = extractYearsFromText(question);
  if (hasInvalidYear && years.length === 0) {
    return ValidatedAiIntentSchema.parse({
      intent: "unsupported",
      districtIds: [],
      categoryId: "ALL",
      year: 2024,
      metric: "rate_per_lakh",
      scope: "statistical",
      locale,
      needsClarification: true,
      clarificationQuestion:
        locale === "ta"
          ? "செயற்கை தரவுத்தொகுப்பு 2021 முதல் 2025 வரையிலான ஆண்டுகளை மட்டுமே கொண்டுள்ளது. தயவுசெய்து இந்த வரம்பிற்குள் ஒரு ஆண்டைக் குறிப்பிடவும்."
          : "The synthetic dataset covers years 2021 through 2025 only. Please specify a year within 2021–2025.",
    });
  }

  const year = years[0] ?? context?.year ?? 2024;
  const comparisonYear = years[1];

  const isSafetyQuestion =
    /\b(safe|safest|dangerous|most dangerous|crime risk)\b/i.test(question) ||
    question.includes("பத்திரம்") ||
    question.includes("பாதுகாப்பு") ||
    question.includes("பாதுகாப்பானது") ||
    question.includes("ஆபத்து");
  const isReversal =
    /\b(reversal|reverse|more\s+(?:\w+\s+)*cases.*lower\s+rate|lower\s+rate.*more\s+(?:\w+\s+)*cases)\b/i.test(
      question
    ) ||
    question.includes("தரவரிசை") ||
    question.includes("மாற்றம்");
  const isMethodology =
    /\b(how is.*calculated|formula|per lakh|normalization|normalisation|methodology)\b/i.test(
      question
    ) ||
    question.includes("சூத்திரம்") ||
    question.includes("கணக்கிடப்படுகிறது");
  const isDataQuality =
    /\b(missing|null|incomplete|zero|data quality|coverage)\b/i.test(
      question
    ) ||
    question.includes("விடுபட்ட") ||
    question.includes("தரவுத் தரம்");
  const isTrend =
    /\b(trend|history|historical|over time|2021.*2025)\b/i.test(question) ||
    question.includes("போக்கு") ||
    question.includes("வரலாறு");
  const isComparison =
    districtIds.length === 2 ||
    /\b(compare|versus|vs|higher than|lower than)\b/i.test(question) ||
    question.includes("ஒப்பிடு") ||
    question.includes("விட");

  const metric: ValidatedAiIntent["metric"] = isSafetyQuestion
    ? "safety"
    : /\b(raw count|total cases|registered cases)\b/i.test(lower) ||
        question.includes("எண்ணிக்கை")
      ? "raw_count"
      : "rate_per_lakh";

  const scope: ValidatedAiIntent["scope"] = isSafetyQuestion
    ? "safety_assessment"
    : "statistical";

  const operator: ValidatedAiIntent["operator"] =
    /\b(less than|lower than|fewer)\b/i.test(question) ||
    question.includes("குறைவு")
      ? "less_than"
      : /\b(greater than|higher than|more than)\b/i.test(question) ||
          question.includes("அதிகம்")
        ? "greater_than"
        : undefined;

  let intent: AiIntentType = "district_overview";
  let needsClarification = false;
  let clarificationQuestion: string | undefined;

  if (isReversal) {
    intent = "ranking_reversal";
  } else if (isSafetyQuestion) {
    intent = "claim_validation";
  } else if (isMethodology) {
    intent = "methodology";
  } else if (isDataQuality) {
    intent = "data_quality";
  } else if (isComparison) {
    intent = "district_comparison";
    if (districtIds.length < 2 && !isReversal) {
      needsClarification = true;
      clarificationQuestion =
        locale === "ta"
          ? "ஒப்பீட்டிற்காக இரண்டு தமிழ்நாடு மாவட்டங்களைக் குறிப்பிடவும் (எ.கா., சென்னை மற்றும் கரூர்)."
          : "Please specify two Tamil Nadu districts to compare (for example, Chennai and Karur).";
    }
  } else if (isTrend) {
    intent = "historical_trend";
  } else if (categoryId !== "ALL") {
    intent = "category_analysis";
  } else if (districtIds.length === 1) {
    intent = "normalized_rate";
  }

  return ValidatedAiIntentSchema.parse({
    intent,
    districtIds,
    categoryId,
    year,
    ...(comparisonYear ? { comparisonYear } : {}),
    metric,
    ...(operator ? { operator } : {}),
    scope,
    locale,
    needsClarification,
    ...(clarificationQuestion ? { clarificationQuestion } : {}),
  });
}
