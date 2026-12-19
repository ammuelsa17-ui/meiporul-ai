export const enDictionary = {
  meta: {
    title: "MEIPORUL AI — Beyond Numbers. Towards Truth.",
    description:
      "Bilingual, explainable civic intelligence platform for interpreting Tamil Nadu registered crime statistics responsibly in demonstration mode.",
  },
  common: {
    brandName: "MEIPORUL AI",
    brandTamil: "மெய்ப்பொருள் AI",
    tagline: "Beyond Numbers. Towards Truth.",
    demoBadge: "Demonstration Mode • Synthetic Data Only",
    demoShort: "Synthetic Demo",
    datasetLabel: "Dataset",
    skipToContent: "Skip to main content",
    languageLabel: "Language",
    switchToTamil: "தமிழ்",
    switchToEnglish: "English",
    themeLight: "Switch to light theme",
    themeDark: "Switch to dark theme",
    explorePlatform: "Explore Platform",
    readMethodology: "Methodology",
    openMenu: "Open navigation menu",
    closeMenu: "Close navigation menu",
    collapseSidebar: "Collapse sidebar",
    expandSidebar: "Expand sidebar",
    unavailable: "Unavailable",
    comingInPhase: "Scheduled for upcoming phase",
    currentPhaseBadge: "Active in Phase 4",
    upcomingPhaseBadge: "Upcoming Phase",
    backToOverview: "Back to Overview",
    backToHome: "Back to Home",
  },
  nav: {
    groups: {
      intelligence: "INTELLIGENCE",
      workspace: "WORKSPACE",
      resources: "RESOURCES",
      administration: "ADMINISTRATION",
    },
    items: {
      landing: "Landing",
      overview: "Overview",
      explorer: "District Explorer",
      compare: "Comparison Lab",
      validate: "Claim Validator",
      insights: "AI Insights",
      workspace: "Saved Analyses",
      reports: "Reports",
      notifications: "Notifications",
      methodology: "Data Transparency",
      settings: "Settings",
      demo: "Demo Profile",
      admin: "Admin Console",
      privacy: "Privacy",
      terms: "Terms",
    },
    landingLinks: {
      overview: "Platform Overview",
      demo: "Interactive Demo",
      howItWorks: "How It Works",
      methodology: "Methodology",
    },
  },
  landing: {
    heroEyebrow: "ADAPTIX 2026 • Bilingual Civic Intelligence Prototype",
    heroTitle: "More registered crimes does not necessarily mean more danger.",
    heroSubtitle:
      "MEIPORUL AI helps citizens, journalists, and researchers detect misleading statistical comparisons across Tamil Nadu's 38 districts through population normalization, explicit missing-data rules, and evidence-backed verification.",
    heroPrimaryCta: "Enter Intelligence Workspace",
    heroSecondaryCta: "Inspect Methodology",
    heroDisclosure:
      "Mandatory Demo Disclosure: All figures shown are independently generated synthetic data (seed synth-tn-v1.0.0) and do not represent actual district safety.",
    liveOverviewTitle: "Synthetic Dataset Baseline (2024)",
    liveOverviewCases: "Total Synthetic Cases",
    liveOverviewRate: "Weighted Statewide Rate",
    liveOverviewCoverage: "District Coverage",
    perLakhUnit: "per 100,000 pop.",
    demoSectionTitle: "Interactive Ranking Reversal Demonstration",
    demoSectionSubtitle:
      "Adjust the fictional district case counts and populations below. Our Phase 3 deterministic engine evaluates whether raw counts and population-adjusted rates reverse.",
    demoDistrictA: "Fictional District A (Metro Profile)",
    demoDistrictB: "Fictional District B (Compact Profile)",
    demoCasesLabel: "Registered Cases",
    demoPopulationLabel: "Population",
    demoRateLabel: "Rate per Lakh",
    demoReversalDetected: "Ranking Reversal Detected",
    demoNoReversal: "Consistent Direction (No Reversal)",
    demoResetFixture: "Reset to Curated Fixture (12k vs 6k)",
    problemTitle: "Why Raw Crime Numbers Mislead",
    problemSubtitle:
      "Without statistical validation and demographic context, raw tables distort public understanding.",
    problems: [
      {
        title: "Population Differences",
        body: "A district with 4 million residents naturally logs more cases than a district with 1 million residents, even at half the per-capita rate.",
      },
      {
        title: "Silent Missing-Data Coercion",
        body: "Converting missing or unreported records into zero artificially depresses totals and masks reporting gaps.",
      },
      {
        title: "Reporting vs. Actual Safety",
        body: "Registered cases measure policing and reporting activity—not actual incidence or regional safety.",
      },
      {
        title: "Incompatible Periods & Categories",
        body: "Comparing different years or overlapping offence definitions produces invalid conclusions.",
      },
    ],
    capabilitiesTitle: "Platform Capabilities",
    capabilitiesSubtitle:
      "Built as a modular monolith with deterministic engines powering every view.",
    capabilities: [
      {
        title: "District Explorer",
        status: "Phase 5",
        body: "Interactive 38-district map with licensed/schematic boundary disclosure and accessible tabular view.",
      },
      {
        title: "Comparison Lab",
        status: "Active",
        body: "Side-by-side district comparisons with automated ranking-reversal detection and evidence cards.",
      },
      {
        title: "Claim Validator",
        status: "Active",
        body: "Evaluates statistical claims as Supported, Contradicted, Misleading, Insufficient Evidence, or Not Verifiable.",
      },
      {
        title: "Explainable AI Assistant",
        status: "Active",
        body: "Server-only Gemini narration grounded strictly in verified deterministic calculations, with offline fallback.",
      },
      {
        title: "Bilingual Accessibility",
        status: "Active",
        body: "Full English and Tamil interfaces with synchronized statistical explanations.",
      },
      {
        title: "Data Transparency",
        status: "Active",
        body: "Open formulas, dataset version metadata, missing-data logs, and strict synthetic-data disclosures.",
      },
    ],
    pipelineTitle: "How MEIPORUL AI Works",
    pipelineSubtitle:
      "Every figure passes through a deterministic pipeline before any explanation is rendered.",
    pipelineSteps: [
      {
        step: "01",
        title: "Data Retrieval",
        desc: "Allowlisted queries fetch versioned synthetic records.",
      },
      {
        step: "02",
        title: "Validation",
        desc: "Detects missing values, duplicates, and period mismatches.",
      },
      {
        step: "03",
        title: "Computation",
        desc: "Exact integer cross-multiplication and weighted rates.",
      },
      {
        step: "04",
        title: "Evidence",
        desc: "Generates deterministic SHA-256 evidence IDs and provenance.",
      },
      {
        step: "05",
        title: "Explanation",
        desc: "Renders bilingual Tamil and English interpretations.",
      },
    ],
    responsibleTitle: "Responsible AI & Privacy Architecture",
    responsiblePoints: [
      "100% synthetic crime and population figures across all 38 districts.",
      "Fictional demo personas only — zero real names, emails, phones, or IDs.",
      "Simulated notification previews only — zero external emails, SMS, or push calls.",
      "No facial recognition, individual risk scoring, predictive policing, or tracking.",
    ],
    footerNotice:
      "MEIPORUL AI is an open civic technology prototype built for ADAPTIX 2026. All datasets are synthetic.",
    footerLinks: {
      methodology: "Methodology",
      privacy: "Privacy",
      terms: "Terms",
      accessibility: "Accessibility",
    },
  },
  shell: {
    phaseNoticeTitle: "Module Scheduled for Upcoming Phase",
    phaseNoticeBody:
      "This route is scaffolded as part of the Phase 4 application shell. Full interactive workflows for this module will be enabled in its dedicated phase.",
    overviewTitle: "Intelligence Overview (Synthetic Baseline)",
    overviewSubtitle:
      "Live metrics computed by the Phase 3 Analytics & Validation engines from synthetic dataset synth-tn-v1.0.0.",
    topDistrictsTitle: "Top 10 Districts by Normalized Rate (Synthetic 2024)",
    tableHeaders: {
      rank: "Rank",
      district: "District",
      cases: "Registered Cases",
      population: "Population",
      rate: "Rate / Lakh",
      coverage: "Coverage",
    },
  },
  dashboard: {
    title: "Intelligence Dashboard",
    subtitle:
      "Deterministic synthetic crime & population analytics across all 38 Tamil Nadu districts.",
    filterDistrict: "District",
    filterAllDistricts: "All 38 Districts (Statewide)",
    filterYear: "Reporting Year",
    filterCategory: "Crime Category",
    filterAllCategories: "All 12 Demo Categories",
    filterMetric: "Metric",
    metricCases: "Registered Cases",
    metricRate: "Cases per Lakh Pop.",
    resetFilters: "Reset Filters",
    kpiTotalCases: "Registered Cases",
    kpiRatePerLakh: "Rate per Lakh",
    kpiCoverage: "District Coverage",
    kpiYoY: "YoY Change",
    kpiCompleteness: "Data Completeness",
    kpiPopulation: "Applicable Population",
    trendsTitle: "Historical Trend Analysis (2021–2025)",
    trendsSubtitle:
      "Missing values are never interpolated or converted to zero. Hover for exact values.",
    categoriesTitle: "Crime Category Distribution",
    categoriesSubtitle:
      "Mutually exclusive demonstration categories; population is never double-counted.",
    rankingTitle: "District Statistical Overview",
    rankingSubtitle:
      "Rankings reflect only the selected synthetic metric and do not indicate regional safety.",
    searchDistrictPlaceholder: "Search district (EN / தமிழ்)...",
    dataQualityTitle: "Data Quality & Coverage",
    expectedRecords: "Expected Records",
    availableRecords: "Valid Records",
    missingRecords: "Missing Crime Records",
    missingPopulations: "Missing Populations",
    coveragePct: "Coverage",
    insightTitle: "Deterministic Contextual Insight",
  },
  explorer: {
    title: "GIS District Explorer",
    subtitle:
      "Self-contained 38-district Tamil Nadu choropleth explorer (MIT-licensed boundaries, synthetic data).",
    mapTab: "Interactive Map",
    tableTab: "Accessible Table",
    fitState: "Fit Tamil Nadu",
    resetView: "Reset View",
    legendTitle: "Choropleth Legend (Equal Interval)",
    missingDataLabel: "Missing / Unavailable Data",
    selectDistrictPrompt: "Click any district polygon or table row to inspect its profile.",
    openInCompare: "Preview in Comparison Lab (Phase 6)",
    geoAttribution:
      "Boundaries: datta07/INDIAN-SHAPEFILES (MIT License) • Statistics: Synthetic Demo Data (synth-tn-v1.0.0)",
    yearLabel: "Year",
    casesLabel: "Registered Cases",
    populationLabel: "Population",
    rateLabel: "Rate / Lakh",
    completenessLabel: "Coverage",
    methodologyLabel: "Formula: (Registered Cases × 100,000) / Population",
    noDistrictSelected: "No district selected",
  },
  compare: {
    title: "Comparison Lab",
    subtitle:
      "Side-by-side district workbench with population normalization, ranking-reversal detection, and calculation inspection.",
    districtALabel: "District A",
    districtBLabel: "District B",
    yearALabel: "Year A",
    yearBLabel: "Year B (Historical)",
    swapDistricts: "Swap Districts",
    resetFilters: "Reset",
    identicalWarning:
      "Select two different districts or two different years for a meaningful comparison.",
    reversalTitle: "Ranking Reversal Detected",
    noReversalTitle: "Consistent Ranking Direction",
    calcInspectorTitle: "Calculation & Methodology Inspector",
    rawDiffLabel: "Raw Case Difference",
    rateDiffLabel: "Rate Difference (per Lakh)",
    copySummary: "Copy Summary",
    copied: "Copied",
    openInValidator: "Validate as Claim",
    scenariosTitle: "Educational Demonstration Scenarios",
    scenariosSubtitle:
      "One-click curated fixtures (separate from district dataset) and synthetic district presets.",
    historicalTrendTitle: "Historical Trajectory Comparison (2021–2025)",
    sideBySideChartTitle: "Side-by-Side Comparison",
  },
  validate: {
    title: "Statistical Claim Validator",
    subtitle:
      "Deterministic, evidence-backed verification of statistical claims (zero AI guesswork).",
    builderTitle: "Structured Claim Builder",
    subjectDistrict: "Subject District",
    comparisonDistrict: "Comparison District",
    year: "Reporting Year",
    category: "Crime Category",
    metric: "Statistical Metric",
    operator: "Relationship Operator",
    claimedValue: "Claimed Value (optional)",
    multiplier: "Multiplier (optional)",
    scope: "Interpretation Scope",
    omitsContext: "Statement omits population context (raw counts only)",
    evaluateBtn: "Evaluate Claim",
    claimPreviewLabel: "Generated Claim Statement",
    examplesTitle: "One-Click Educational Examples (All 5 Verdicts)",
    openComparison: "Open Supporting Comparison",
    verdicts: {
      SUPPORTED: "Supported (Synthetic Dataset)",
      CONTRADICTED: "Contradicted (Synthetic Dataset)",
      MISLEADING: "Misleading Interpretation",
      INSUFFICIENT_EVIDENCE: "Insufficient Evidence",
      NOT_VERIFIABLE: "Not Verifiable",
    },
    operators: {
      greater_than: "Greater than (>)",
      less_than: "Less than (<)",
      equal_to: "Equal to (=)",
      at_least: "At least (>=)",
      at_most: "At most (<=)",
      percentage_difference: "Percentage difference (%)",
      multiplicative: "At least N× larger",
      historical_increase: "Historical increase",
      historical_decrease: "Historical decrease",
    },
    scopes: {
      statistical: "Statistical Comparison",
      safety_assessment: "Regional Safety Assessment",
      predictive_risk: "Future Risk Prediction",
    },
    metricSafety: "Actual District Safety",
    nlNoteTitle: "Natural-Language Claim Extraction",
    nlNoteBody:
      "Enter a claim in English or Tamil (<= 1,000 chars). Parameters are extracted and verified deterministically; synthetic data cannot verify real-world safety.",
    nlInputLabel: "Natural-Language Claim (Optional)",
    nlInputPlaceholder: "e.g. Chennai has more registered cases than Karur in 2024",
    nlExtractBtn: "Extract & Validate",
  },
  insights: {
    title: "Explainable AI Insights",
    subtitle:
      "Evidence-grounded bilingual statistical explanations powered by deterministic engines and optional server-only Gemini narration.",
    privacyWarning:
      "Privacy Notice: Do not enter personal names, emails, phone numbers, or confidential details. Queries are screened and never stored on the server. AI-assisted requests may be processed by Google Gemini when enabled.",
    contextDistrict: "Context District",
    contextYear: "Context Year",
    questionLabel: "Ask a Statistical Question (EN / தமிழ்)",
    questionPlaceholder:
      "e.g. Why does Chennai have more registered cases than Karur but a lower rate?",
    askBtn: "Analyze Question",
    clearBtn: "Clear Conversation",
    copyBtn: "Copy Explanation",
    copiedBtn: "Copied",
    suggestedTitle: "Suggested Statistical Questions",
    suggestedQuestions: [
      "Why does a district have more registered cases but a lower rate?",
      "Compare Chennai and Karur for 2024.",
      "How is crime rate per lakh calculated?",
      "Why is population normalization important?",
      "What happens when population information is missing?",
      "Explain the difference between registered cases and actual regional safety.",
      "Why can a statistical claim be misleading?",
    ],
    followUpsTitle: "Follow-up Questions",
    emptyTitle: "Ask a Statistical Question",
    emptyDesc:
      "Select a suggested question or type your own in English or Tamil. All numbers come from verified Phase 3 engines.",
    modes: {
      gemini_grounded: "Gemini-Assisted (Grounded)",
      deterministic_fallback: "Deterministic Statistical Explanation",
      cached_validated: "Cached Validated Explanation",
      clarification_required: "Clarification Required",
      usage_limit_reached: "Usage Limit Reached (Deterministic Fallback)",
      ai_unavailable: "AI Temporarily Unavailable (Deterministic Fallback)",
    },
  },
  evidence: {
    title: "Evidence & Provenance",
    evidenceId: "Evidence ID",
    formula: "Formula",
    coverage: "Coverage",
    unit: "Unit",
    datasetVersion: "Dataset Version",
    sourceRecords: "Source Records",
    inputs: "Calculation Inputs",
    limitations: "Interpretation Limitations",
    expandDetails: "Inspect Calculation Inputs & Limitations",
  },
  demoAuth: {
    title: "Demo Access & Fictional Personas",
    subtitle:
      "Select a fictional persona for an isolated 24-hour demo workspace. No personal information or real credentials are collected.",
    signInBtn: "Start Demo Session",
    activeBadge: "Active Session",
    signOutBtn: "Sign Out & Revoke Session",
    switchRoleHint: "Selecting another persona rotates your session token.",
    expiresLabel: "Session Expires",
    storageNotice:
      "Local demo mode stores temporary workspace data in server memory (non-durable across server restarts).",
    signInPromptTitle: "Demo Session Required to Save",
    signInPromptBody:
      "Public statistics require no login. Sign in with a one-click fictional persona to save comparisons, claims, and notifications.",
    goToDemoAuth: "Choose Demo Persona",
  },
  settings: {
    title: "Profile & Preferences",
    subtitle:
      "Manage non-personal display, statistical default, and simulated notification preferences.",
    saveBtn: "Save Preferences",
    savedMsg: "Preferences updated for this demo session.",
    resetWorkspaceBtn: "Clear My Workspace",
    resetConfirm: "Clear all saved comparisons, claims, and notifications in this session?",
  },
  workspace: {
    title: "Saved Workspace",
    subtitle:
      "Session-isolated comparisons, structured claim validations, and future report integration.",
    comparisonsTab: "Saved Comparisons",
    claimsTab: "Saved Claims",
    reportsTab: "Saved Reports",
    saveComparisonBtn: "Save Comparison",
    saveClaimBtn: "Save Claim",
    savedBadge: "Saved to Workspace",
    reopenBtn: "Reopen",
    deleteBtn: "Delete",
    emptyComparisons: "No saved comparisons yet. Save one from Comparison Lab.",
    emptyClaims: "No saved claims yet. Save one from Claim Validator.",
    reportsNotice:
      "CSV and print-friendly PDF report generation will be enabled in Phase 9.",
  },
  notifications: {
    title: "Notification Centre",
    subtitle:
      "In-app demo notifications and simulated external communication previews (no real emails, SMS, or push calls).",
    markAllRead: "Mark All Read",
    markRead: "Mark Read",
    deleteBtn: "Delete",
    unreadLabel: "Unread",
    emptyTitle: "No notifications",
    emptyDesc: "Workspace events and simulated previews will appear here.",
    simulatedPreviewsTitle: "Simulated External Communication Previews",
    simulatedBadge: "SIMULATED / PREVIEW ONLY",
  },
  admin: {
    title: "Demo Administrator Console",
    subtitle:
      "Isolated workspace administration for DEMO_ADMIN persona only. Never grants infrastructure or cross-session access.",
    accessDeniedTitle: "Administrator Access Restricted",
    accessDeniedBody:
      "Only the fictional Demo Administrator (DEMO_ADMIN) persona can access this console.",
    workspaceOverviewTitle: "Current Workspace Summary",
    datasetInfoTitle: "Read-Only Synthetic Dataset & Quality Issues",
    simulatorTitle: "Notification Simulator",
    simulateBtn: "Generate Preview & Notify Workspace",
    auditTitle: "Workspace Audit Trail",
    resetBtn: "Reset Current Demo Workspace",
  },
  reportsPage: {
    title: "Statistical Reports & Exports",
    subtitle:
      "Generate verified synthetic reports with formula-safe CSV downloads, print-friendly PDF layouts, and dataset attribution.",
    scopeLabel: "Report Scope",
    scopeStatewide: "Statewide Overview (38 Districts)",
    scopeComparison: "District Comparison",
    generateBtn: "Generate Report",
    downloadCsvBtn: "Download CSV (Formula-Safe)",
    printPdfBtn: "Print / Save as PDF",
    saveReportBtn: "Save Report to Workspace",
    methodologyLabel: "Calculation Methodology & Attribution",
    limitationsLabel: "Synthetic Data & Interpretation Limitations",
    emptyReports: "No saved reports yet. Generate and save one from the Reports page.",
  },
  transparencyPage: {
    title: "Data Transparency Centre",
    subtitle:
      "Open documentation of synthetic methodology, statistical formulas, data quality checks, geographic licensing, and responsible interpretation.",
    methodologyTitle: "1. Synthetic Dataset Methodology",
    methodologyBody:
      "All figures in synth-tn-v1.0.0 are independently generated using a deterministic Mulberry32 PRNG (seed: MEIPORUL-AI-2026-SEED-V1) across 38 districts, 5 years (2021–2025), and 12 mutually exclusive demonstration categories. Missing records are stored as NULL/missing and never converted to zero.",
    formulasTitle: "2. Authoritative Statistical Formulas",
    qualityTitle: "3. Active Data Quality Checks",
    geoTitle: "4. Geographic Data License & Attribution",
    referencesTitle: "5. Government Publication References (Research Context Only)",
    referencesNote:
      "Government publications are structural and research references only—they are NOT the source of MEIPORUL AI's synthetic crime values.",
    integrationsTitle: "6. Real Functional vs. Simulated Integrations",
  },
  privacyPage: {
    title: "Privacy Policy (Demonstration Mode)",
    subtitle:
      "MEIPORUL AI operates exclusively in demonstration mode without collecting personal information.",
  },
  termsPage: {
    title: "Terms of Use & Synthetic Data Disclosure",
    subtitle:
      "Rules governing responsible interpretation of synthetic civic intelligence demonstrations.",
  },
} as const;

export type Dictionary = {
  meta: { title: string; description: string };
  common: Record<keyof typeof enDictionary.common, string>;
  nav: {
    groups: Record<keyof typeof enDictionary.nav.groups, string>;
    items: Record<keyof typeof enDictionary.nav.items, string>;
    landingLinks: Record<keyof typeof enDictionary.nav.landingLinks, string>;
  };
  landing: {
    heroEyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    heroDisclosure: string;
    liveOverviewTitle: string;
    liveOverviewCases: string;
    liveOverviewRate: string;
    liveOverviewCoverage: string;
    perLakhUnit: string;
    demoSectionTitle: string;
    demoSectionSubtitle: string;
    demoDistrictA: string;
    demoDistrictB: string;
    demoCasesLabel: string;
    demoPopulationLabel: string;
    demoRateLabel: string;
    demoReversalDetected: string;
    demoNoReversal: string;
    demoResetFixture: string;
    problemTitle: string;
    problemSubtitle: string;
    problems: ReadonlyArray<{ title: string; body: string }>;
    capabilitiesTitle: string;
    capabilitiesSubtitle: string;
    capabilities: ReadonlyArray<{ title: string; status: string; body: string }>;
    pipelineTitle: string;
    pipelineSubtitle: string;
    pipelineSteps: ReadonlyArray<{ step: string; title: string; desc: string }>;
    responsibleTitle: string;
    responsiblePoints: readonly string[];
    footerNotice: string;
    footerLinks: Record<keyof typeof enDictionary.landing.footerLinks, string>;
  };
  shell: {
    phaseNoticeTitle: string;
    phaseNoticeBody: string;
    overviewTitle: string;
    overviewSubtitle: string;
    topDistrictsTitle: string;
    tableHeaders: Record<keyof typeof enDictionary.shell.tableHeaders, string>;
  };
  dashboard: Record<keyof typeof enDictionary.dashboard, string>;
  explorer: Record<keyof typeof enDictionary.explorer, string>;
  compare: Record<keyof typeof enDictionary.compare, string>;
  validate: {
    title: string;
    subtitle: string;
    builderTitle: string;
    subjectDistrict: string;
    comparisonDistrict: string;
    year: string;
    category: string;
    metric: string;
    operator: string;
    claimedValue: string;
    multiplier: string;
    scope: string;
    omitsContext: string;
    evaluateBtn: string;
    claimPreviewLabel: string;
    examplesTitle: string;
    openComparison: string;
    verdicts: Record<keyof typeof enDictionary.validate.verdicts, string>;
    operators: Record<keyof typeof enDictionary.validate.operators, string>;
    scopes: Record<keyof typeof enDictionary.validate.scopes, string>;
    metricSafety: string;
    nlNoteTitle: string;
    nlNoteBody: string;
    nlInputLabel: string;
    nlInputPlaceholder: string;
    nlExtractBtn: string;
  };
  insights: {
    title: string;
    subtitle: string;
    privacyWarning: string;
    contextDistrict: string;
    contextYear: string;
    questionLabel: string;
    questionPlaceholder: string;
    askBtn: string;
    clearBtn: string;
    copyBtn: string;
    copiedBtn: string;
    suggestedTitle: string;
    suggestedQuestions: readonly string[];
    followUpsTitle: string;
    emptyTitle: string;
    emptyDesc: string;
    modes: Record<
      | "gemini_grounded"
      | "deterministic_fallback"
      | "cached_validated"
      | "clarification_required"
      | "usage_limit_reached"
      | "ai_unavailable",
      string
    >;
  };
  evidence: Record<keyof typeof enDictionary.evidence, string>;
  demoAuth: Record<keyof typeof enDictionary.demoAuth, string>;
  settings: Record<keyof typeof enDictionary.settings, string>;
  workspace: Record<keyof typeof enDictionary.workspace, string>;
  notifications: Record<keyof typeof enDictionary.notifications, string>;
  admin: Record<keyof typeof enDictionary.admin, string>;
  reportsPage: Record<keyof typeof enDictionary.reportsPage, string>;
  transparencyPage: Record<keyof typeof enDictionary.transparencyPage, string>;
  privacyPage: Record<keyof typeof enDictionary.privacyPage, string>;
  termsPage: Record<keyof typeof enDictionary.termsPage, string>;
};
