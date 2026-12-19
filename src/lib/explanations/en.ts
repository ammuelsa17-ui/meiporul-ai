export const EN_TEMPLATES = {
  syntheticDisclaimer:
    "Note: All figures are from the synthetic demonstration dataset and do not represent actual district safety.",
  rateAvailable: (district: string, cases: number, pop: number, rate: string) =>
    `${district} recorded ${cases.toLocaleString("en-US")} registered cases across a population of ${pop.toLocaleString("en-US")}, yielding ${rate} cases per 100,000 population.`,
  rateUnavailableMissingData: (district: string) =>
    `Normalized rate for ${district} is unavailable because population or case count data is missing (never converted to zero).`,
  comparisonIncompatible:
    "Direct comparison is blocked because the selected records differ in reporting year, category, or dataset version.",
  comparisonReversal: (
    higherCountName: string,
    higherCount: number,
    higherRateName: string,
    higherRate: string,
    lowerRateName: string,
    lowerRate: string
  ) =>
    `Ranking reversal detected: ${higherCountName} has more registered cases (${higherCount.toLocaleString("en-US")}), but ${higherRateName} has a higher population-adjusted rate (${higherRate} vs ${lowerRate} per lakh).`,
  comparisonConsistent: (
    nameA: string,
    casesA: number,
    rateA: string,
    nameB: string,
    casesB: number,
    rateB: string
  ) =>
    `${nameA} (${casesA.toLocaleString("en-US")} cases; ${rateA}/lakh) and ${nameB} (${casesB.toLocaleString("en-US")} cases; ${rateB}/lakh) align in direction across both raw counts and normalized rates.`,
  comparisonEqual: (nameA: string, nameB: string) =>
    `${nameA} and ${nameB} have equal values on the compared metric.`,
  historicalChange: (
    fromYear: number,
    toYear: number,
    casesFrom: number,
    casesTo: number,
    rateFrom: string,
    rateTo: string
  ) =>
    `From ${fromYear} to ${toYear}, registered cases moved from ${casesFrom.toLocaleString("en-US")} to ${casesTo.toLocaleString("en-US")}, while the population-adjusted rate changed from ${rateFrom} to ${rateTo} per lakh.`,
  verdictSupported: (valA: string, valB: string) =>
    `Supported by synthetic demonstration data (compared values: ${valA} vs ${valB}).`,
  verdictContradicted: (valA: string, valB: string) =>
    `Contradicted by synthetic demonstration data (observed values: ${valA} vs ${valB}).`,
  verdictMisleading: (valA: string, valB: string) =>
    `Misleading interpretation: while raw counts (${valA} vs ${valB}) match the statement, omitting population normalization reverses the comparison.`,
  verdictInsufficient:
    "Insufficient evidence: required statistical records or population figures are missing or incompatible.",
  verdictNotVerifiable:
    "Not verifiable: synthetic registered crime statistics cannot establish actual regional safety or future criminal risk.",
} as const;
