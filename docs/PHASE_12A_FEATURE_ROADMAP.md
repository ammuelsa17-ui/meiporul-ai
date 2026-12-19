# MEIPORUL AI — Phase 12A Feature Roadmap & Prioritized Implementation Sequence

**Objective:** Elevate MEIPORUL AI from a functional verified prototype into a standout civic-intelligence platform without duplicating existing modules, altering database schemas, or introducing paid dependencies.

---

## 1. Proposed Meaningful New Features

### Feature 1: Interactive Rank-Reversal Slopegraph & "Per-Lakh Explainer" Lens (`Comparison Lab`)
- **User Problem:** Side-by-side bar charts in `CompareClient.tsx` require users to mentally map why District A leads in raw cases while District B leads in population-adjusted rate.
- **Functionality:** A visual two-column slopegraph linking **Rank by Registered Cases (Left)** to **Rank by Rate per Lakh (Right)** for the selected districts (or top-10 state context), highlighting crossing lines when a ranking reversal occurs.
- **UI/UX Design:** Crisp SVG/Recharts slope lines using Navy (`--chart-2`) and Teal (`--chart-1`), Amber (`--brand-amber`) crossing highlight, and keyboard-navigable tabular fallback.
- **Dependencies:** Existing `compareDistrictsService` and `detectRankingReversal` (zero new backend APIs).

### Feature 2: District Intelligence Drawer & "Compare with State / Neighbor" Quick Actions (`Explorer` & `Dashboard`)
- **User Problem:** On tablet/mobile in `ExplorerClient.tsx`, clicking a district polygon updates a profile card below the map, forcing scroll-back; users also lack one-click comparison against the statewide weighted rate.
- **Functionality:** Compact sticky/slide-over District Intelligence Drawer showing the district's 5-year sparkline, statewide-rate delta, data-completeness badge, and one-click **"Compare with Chennai / Statewide"** or **"Open in Claim Validator"** actions.
- **UI/UX Design:** Slide-over drawer on desktop/tablet (`lg`/`md`) and bottom sheet on mobile (`375px`), with `FocusTrap` and `Escape` dismissal.
- **Dependencies:** Existing `/api/v1/districts/[id]` and `/api/v1/trends`.

### Feature 3: Guided Public Data Storytelling ("3 Myths About Crime Numbers") (`Landing` & `Methodology`)
- **User Problem:** First-time citizens may not immediately understand *why* raw counts mislead or how missing data differs from zero.
- **Functionality:** Interactive 3-card scrollytelling / stepper walkthrough on the Landing Page and Transparency Centre using the curated Phase 2 fixtures (Scenario A: Ranking Reversal, Scenario B: Missing Population -> Unavailable, Scenario C: Zero Cases -> Valid Zero Rate).
- **UI/UX Design:** Editorial stepper with live deterministic recalculation, bilingual EN/TA toggle, and direct "Try this in Comparison Lab" links.
- **Dependencies:** Existing Phase 3 `CURATED_SCENARIOS` and `deterministic-explainer`.

### Feature 4: Claim Extraction Token Highlighter (`Claim Validator`)
- **User Problem:** When users enter a natural-language claim in `ValidateClient.tsx`, it is not immediately obvious which words mapped to `subjectDistrict`, `year`, `metric`, or `operator` before the deterministic verdict ran.
- **Functionality:** Displays pill-style extracted parameter chips (`District: Chennai`, `Year: 2024`, `Metric: Rate/Lakh`, `Operator: >`) right below the NL input with a "Edit in Builder" sync.
- **UI/UX Design:** Compact inline chip bar using `--bg-subtle` and `--border-default`, showing `"Unrecognized / Ambiguous"` in Amber when extraction is incomplete.
- **Dependencies:** Existing `extractStatisticalIntent` output returned by `/api/v1/validate-claim`.

### Feature 5: Evidence Provenance & Confidence Strip + Bounded-Context Inspector (`AI Insights` & `Reports`)
- **User Problem:** Users seeing `gemini_grounded` vs `ai_unavailable` want to inspect *exactly* what verified numbers were passed to Gemini and why confidence/coverage is Full vs Partial.
- **Functionality:** Adds a collapsible **"Verified Context Sent to AI"** JSON/table summary and a 3-tier **Data Confidence Pill** (`Complete Coverage`, `Partial Coverage — Missing Records`, `Population Missing`) derived strictly from `ValidationIssue[]` and `dataCoverage`.
- **UI/UX Design:** Restrained accordion inside `InsightsClient.tsx` and `ReportsClient.tsx`, plus a print-clean executive summary header on PDF exports.
- **Dependencies:** Existing `EvidenceRecord` and `ValidationIssue[]` contracts.

### Feature 6: Role-Tailored Workspace Presets & Shareable Deep-Link Snapshots (`Workspace` & `Demo`)
- **User Problem:** `CITIZEN`, `RESEARCHER`, and `JOURNALIST` personas land on the same generic overview and must manually configure filters each time.
- **Functionality:** Role-specific quick-launch cards on `/workspace` and `/dashboard` (e.g., *Journalist: Reversal Watch & Report Export*; *Researcher: Data Quality & Multi-Year Trends*; *Citizen: District Lookup & Claim Checker*), plus one-click **"Copy Shareable Filter Link"** (URL query params, zero personal data).
- **UI/UX Design:** Compact 3-action preset strip; respects RBAC (`ADMINISTRATION` nav hidden unless `role === "admin"`).
- **Dependencies:** Existing `DemoPreferences`, URL query sync, and `AppShell` session role.

---

## 2. Ranked Prioritization Matrix

| Priority | Item | User Impact | Complexity | Importance |
| :---: | :--- | :---: | :---: | :---: |
| **1** | **Accessibility & Shell Polish** (Mobile drawer focus trap, collapsed tooltips, `h1` landmark, `aria-live` status, role-aware Admin nav, self-hosted fonts) | High | Low | **Critical** |
| **2** | **Dashboard & Explorer Ergonomics** (Responsive tab/drawer layout, chart-to-table cross-filtering, Tamil label wrap fixes, missing-data hatch legend) | High | Medium | **High** |
| **3** | **Rank-Reversal Slopegraph** (`Comparison Lab`) | High | Medium | **High** |
| **4** | **AI Bounded-Context Inspector & Role Starter Chips** (`AI Insights`) | Medium | Low | **Medium** |
| **5** | **NL Claim Token Highlighter** (`Claim Validator`) & **Storytelling Stepper** (`Landing`) | Medium | Low–Medium | **Medium** |
| **6** | **Role-Tailored Workspace Presets & Shareable Filter Links** (`Workspace`) | Medium | Low | **Medium** |

---

## 3. Recommended Implementation Sequence & First Milestone

- **Milestone 1 (Phase 12B — Recommended Next):** **Shell Accessibility, Bilingual Typography & Responsive Polish**
  - Focus-trap & focus restoration in `AppShell` mobile drawer, accessible tooltips in collapsed sidebar, `h1` landmark cleanup, self-hosted `Plus Jakarta Sans` + `Noto Sans Tamil` WOFF2 fonts, role-aware Admin nav visibility, unified `aria-live="polite"` toast feedback, and Tamil chart/table wrapping fixes.
  - *Why first:* Delivers immediate WCAG 2.1 AA and mobile/Tamil usability gains across all 15 routes with minimal regression risk.
- **Milestone 2 (Phase 12C):** **Visual Storytelling & Analytical Ergonomics** — Rank-reversal slopegraph in `CompareClient`, District Intelligence Drawer in `ExplorerClient`, and Dashboard chart-to-table cross-filtering.
- **Milestone 3 (Phase 12D):** **AI Transparency & Role Presets** — Bounded-context inspector in `InsightsClient`, NL token chips in `ValidateClient`, and role-tailored presets in `WorkspaceClient`.
