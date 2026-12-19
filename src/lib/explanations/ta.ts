export const TA_TEMPLATES = {
  syntheticDisclaimer:
    "குறிப்பு: அனைத்து எண்களும் செயற்கை மாதிரி தரவுத்தொகுப்பிலிருந்து பெறப்பட்டவை; இவை உண்மையான மாவட்ட பாதுகாப்பைக் குறிக்காது.",
  rateAvailable: (district: string, cases: number, pop: number, rate: string) =>
    `${district} மாவட்டத்தில் ${pop.toLocaleString("en-US")} மக்கள்தொகைக்கு ${cases.toLocaleString("en-US")} வழக்குகள் பதிவு செய்யப்பட்டுள்ளன; ஒரு லட்சம் மக்கள்தொகைக்கான விகிதம் ${rate} ஆகும்.`,
  rateUnavailableMissingData: (district: string) =>
    `${district} மாவட்டத்திற்கான மக்கள்தொகை அல்லது வழக்கு எண்ணிக்கை தரவு இல்லாததால், ஒரு லட்சம் மக்கள்தொகைக்கான விகிதம் கணக்கிடப்படவில்லை (பூஜ்ஜியமாக மாற்றப்படவில்லை).`,
  comparisonIncompatible:
    "தேர்ந்தெடுக்கப்பட்ட பதிவுகள் வெவ்வேறு ஆண்டு, குற்ற வகை அல்லது தரவுத்தொகுப்பு பதிப்பைக் கொண்டிருப்பதால் நேரடி ஒப்பீடு தடுக்கப்பட்டுள்ளது.",
  comparisonReversal: (
    higherCountName: string,
    higherCount: number,
    higherRateName: string,
    higherRate: string,
    lowerRateName: string,
    lowerRate: string
  ) =>
    `தரவரிசை மாற்றம் கண்டறியப்பட்டது: ${higherCountName} அதிக வழக்குகளைக் (${higherCount.toLocaleString("en-US")}) கொண்டுள்ளது, ஆனால் மக்கள்தொகை அடிப்படையிலான விகிதத்தில் ${higherRateName} (${higherRate} vs ${lowerRate} / லட்சம்) அதிகமாக உள்ளது.`,
  comparisonConsistent: (
    nameA: string,
    casesA: number,
    rateA: string,
    nameB: string,
    casesB: number,
    rateB: string
  ) =>
    `${nameA} (${casesA.toLocaleString("en-US")} வழக்குகள்; ${rateA}/லட்சம்) மற்றும் ${nameB} (${casesB.toLocaleString("en-US")} வழக்குகள்; ${rateB}/லட்சம்) ஆகிய இரண்டும் எண்ணிக்கை மற்றும் விகித அடிப்படையில் ஒரே திசையில் உள்ளன.`,
  comparisonEqual: (nameA: string, nameB: string) =>
    `${nameA} மற்றும் ${nameB} ஆகியவை ஒப்பிடப்பட்ட அளவீட்டில் சம மதிப்பைக் கொண்டுள்ளன.`,
  historicalChange: (
    fromYear: number,
    toYear: number,
    casesFrom: number,
    casesTo: number,
    rateFrom: string,
    rateTo: string
  ) =>
    `${fromYear} முதல் ${toYear} வரை பதிவு செய்யப்பட்ட வழக்குகள் ${casesFrom.toLocaleString("en-US")} இலிருந்து ${casesTo.toLocaleString("en-US")} ஆக மாறியுள்ளன; மக்கள்தொகை விகிதம் ஒரு லட்சத்திற்கு ${rateFrom} இலிருந்து ${rateTo} ஆக மாறியுள்ளது.`,
  verdictSupported: (valA: string, valB: string) =>
    `செயற்கை மாதிரி தரவுகளால் ஆதரிக்கப்படுகிறது (மதிப்புகள்: ${valA} vs ${valB}).`,
  verdictContradicted: (valA: string, valB: string) =>
    `செயற்கை மாதிரி தரவுகளால் மறுக்கப்படுகிறது (மதிப்புகள்: ${valA} vs ${valB}).`,
  verdictMisleading: (valA: string, valB: string) =>
    `தவறாக வழிநடத்தும் விளக்கம்: மொத்த எண்ணிக்கை (${valA} vs ${valB}) சரியாக இருந்தாலும், மக்கள்தொகை விகிதத்தைத் தவிர்ப்பதால் தரவரிசை தலைகீழாக மாறுகிறது.`,
  verdictInsufficient:
    "போதிய ஆதாரம் இல்லை: தேவையான புள்ளிவிவரங்கள் அல்லது மக்கள்தொகை தரவுகள் இல்லை அல்லது பொருந்தவில்லை.",
  verdictNotVerifiable:
    "சரிபார்க்க இயலாது: செயற்கை பதிவு செய்யப்பட்ட குற்றப் புள்ளிவிவரங்கள் மூலம் உண்மையான பகுதிப் பாதுகாப்பையோ எதிர்கால அபாயத்தையோ தீர்மானிக்க முடியாது.",
} as const;
