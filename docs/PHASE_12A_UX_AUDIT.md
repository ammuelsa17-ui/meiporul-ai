# MEIPORUL AI — Phase 12A Product Experience & UI/UX Audit

**Audit Scope:** Complete frontend inspection across all 15 localized routes (`en` & `ta`), `AppShell`, design tokens (`src/app/globals.css`), UI primitives (`src/components/ui/`), and all interactive modules (`Landing`, `Dashboard`, `Explorer`, `Compare`, `Validate`, `Insights`, `Reports`, `Workspace`, `Notifications`, `Demo`, `Settings`, `Admin`, `Methodology`, `Privacy`, `Terms`).  
**Constraint:** Audit & specification only — no source code, database schema, or security controls modified.

---

## 1. Existing Capabilities Inventory (Verified Present)

- **15 Localized Routes (`src/app/[locale]/`):** Landing (`/`), Intelligence Dashboard (`/dashboard`), GIS District Explorer (`/explorer`), Comparison Lab (`/compare`), Statistical Claim Validator (`/validate`), AI Insights (`/insights`), Workspace (`/workspace`), Reports (`/reports`), Notifications (`/notifications`), Data Transparency Centre (`/methodology`), Settings (`/settings`), Demo Access (`/demo`), Admin Console (`/admin`), Privacy (`/privacy`), Terms (`/terms`).
- **Design System (`src/app/globals.css`):** Light & `.dark` semantic CSS custom properties (`#0B192C` Deep Navy, `#087F8C`/`#076E7A` Teal, `#F7F8FA` Off-white, `#D97706` Amber, `#64748B` Slate), sequential non-safety-judgmental chart/map tokens (`--chart-1..5`, `--map-1..5`), and `@media print` rules.
- **UI Component Library (`src/components/ui/`):** `Badge`, `Button`, `Card`, `Controls` (`LanguageSwitcher`, `ThemeToggle`), `DataDisplay` (`MetricCard`, `WarningPanel`, `EvidenceCard`, `DemoBanner`), `DataTable`, `States` (`EmptyState`, `ErrorState`, `SkeletonLoader`), and `EvidenceInspector`.
- **Core Intelligence & Bilingual UX:** Deterministic analytics, 38-district MIT GeoJSON Leaflet choropleth, ranking-reversal demo, 5-verdict claim validator, Gemini + deterministic fallback insights, CSV/PDF reports, and 4-persona demo auth/RBAC/workspace.

---

## 2. UI/UX, Accessibility & Responsive Audit Findings

| Area | Route / Component Reference | Specific Issue Observed | Severity |
| :--- | :--- | :--- | :--- |
| **Keyboard & Focus Trap** | `src/components/shell/AppShell.tsx` (lines 193–227) | Mobile navigation drawer has `role="dialog" aria-modal="true"` and `Escape` close, but does not move focus into the drawer on open or trap `Tab` focus inside the drawer. | **High** |
| **Collapsed Sidebar Tooltips** | `src/components/shell/AppShell.tsx` (line 122) | Collapsed desktop sidebar links rely on native HTML `title={isCollapsed ? label : undefined}`, which is inaccessible to keyboard-focus users and touch/screen-reader parity. | **Medium** |
| **Semantic Heading Landmark** | `src/components/shell/AppShell.tsx` + page clients | `AppShell` places `<h1>` in the sticky breadcrumb bar while page views use `<h2>` for the main page title; moving the breadcrumb title to a non-heading text/link and promoting the page title to `<h1>` improves screen-reader landmark clarity. | **Medium** |
| **Self-Hosted Font Bundling** | `src/app/globals.css` (lines 64–65), `src/app/[locale]/layout.tsx` | `--font-sans-en` (`Plus Jakarta Sans`) and `--font-sans-ta` (`Noto Sans Tamil`) are declared in CSS variables without bundled `@font-face` / `next/font` assets, causing fallback to OS system fonts (`Tamil Sangam MN`, `Latha`, `SF Pro`). | **Medium** |
| **Role-Aware Sidebar Noise** | `src/components/shell/AppShell.tsx` (lines 104–140) | `ADMINISTRATION` group (`Admin Console`) is visible to unauthenticated visitors and `citizen`/`researcher` personas, leading to avoidable `Administrator Access Restricted` dead-ends. | **Low** |
| **Dashboard Vertical Density** | `src/components/dashboard/DashboardClient.tsx` | KPIs, 2 charts, 38-row table, data quality, contextual insight, and evidence card stack in a single long column; on `375px` mobile, reaching the district table or insight requires heavy scrolling. | **Medium** |
| **Tablet Map/Profile Split** | `src/components/explorer/ExplorerClient.tsx` | At `768px`, the selected district profile stacks below the `460px` Leaflet map, separating clicked polygon feedback from its numerical summary. | **Medium** |
| **Tamil Label Wrapping** | `DashboardCharts.tsx`, `CompareCharts.tsx`, `DataTable.tsx` | Longer Tamil category names and metric labels can truncate or crowd chart axes/table headers on narrow (`375px`) viewports. | **Medium** |
| **Unified Feedback Region** | `CompareClient.tsx`, `ValidateClient.tsx`, `ReportsClient.tsx` | Save/copy actions use localized inline badges (`Saved to Workspace`) rather than a consistent `aria-live="polite"` toast/status pattern. | **Low** |
| **Cold-Start Prompt Guidance** | `src/components/insights/InsightsClient.tsx` | Empty conversation state could better surface role-tailored starter questions and display a compact preview of the bounded evidence context sent to Gemini. | **Low** |

---

## 3. Proposed Civic-Intelligence Visual Direction & Design System Specification

MEIPORUL AI should embody **Editorial Civic Intelligence** (inspired by public statistical bureaus and investigative data journalism — crisp, calm, verifiable, zero decorative AI clichés).

### 3.1 Color Palette (Trustworthy & Non-Judgmental)
- **Primary Ink & Structure:** Deep Navy `#0B192C` (authority, primary headings), Slate `#334155` / `#475569` (body/muted), Hairline Borders `#CBD5E1` / `#E2E8F0`.
- **Interactive Accent:** Civic Teal `#076E7A` (WCAG AA >= 4.5:1 with `#FFFFFF`, hover `#055862`; dark mode `#1499A8`).
- **Statistical Caution & Provenance:** Warm Amber `#D97706` / `#FEF3C7` (used strictly for ranking-reversal alerts, missing-data notices, and synthetic-data badges — **never** red/green to label districts safe/dangerous).
- **Sequential Data Scale (Choropleth & Charts):** 5-step Ice-to-Navy scale (`#E0F2FE` → `#7DD3FC` → `#087F8C` → `#0E4D64` → `#0B192C`) with explicit `#E2E8F0` + diagonal hatch pattern for `Unavailable / Missing`.

### 3.2 Bilingual Typography & Numeric Precision
- **English:** `Plus Jakarta Sans` (self-hosted WOFF2) for geometric editorial clarity; `font-variant-numeric: tabular-nums` mandatory on all KPIs, tables, and evidence inputs.
- **Tamil:** `Noto Sans Tamil` (self-hosted WOFF2) with `line-height: 1.65` on prose and `1.35` on headings to prevent Tamil vowel-sign (`உயிர்மெய்`) clipping.
- **Type Scale:** Display Hero `clamp(1.875rem, 3vw, 2.75rem)`, Page `h1` `1.5rem` (24px) bold, Section `h2` `1.125rem` (18px) semibold, Card Title `0.9375rem` (15px), Body `0.875rem` (14px), Micro/Metadata `0.75rem` (12px).

### 3.3 Layout, Spacing, Elevation & Motion Rules
- **Grid & Spacing:** 4px/8px base rhythm (`gap-4` / `gap-6`), max content width `1280px` (`max-w-7xl`), generous card padding (`p-5`), crisp `1px` borders (`--border-subtle`) with restrained `--shadow-sm` (no heavy drop shadows, no glassmorphism, no neon gradients).
- **Charts & Maps:** Explicit unit labels (`per 1,00,000` / `லட்சம் மக்களுக்கு`), missing points rendered as gaps (never connected as zero), and one-click `Table View` toggle for every chart.
- **Motion:** Functional micro-transitions only (`150ms cubic-bezier(0.16, 1, 0.3, 1)`), respecting `prefers-reduced-motion: reduce`.
## 4. Phase 12B Resolution Status

- **Resolved in Phase 12B:** Mobile drawer focus management & `Tab` focus trap, accessible collapsed-sidebar `role="tooltip"`, single semantic `<h1>` in `<main>` (`CardTitle` -> `<h2>`), self-hosted WOFF2 `Plus Jakarta Sans` + `Noto Sans Tamil` fonts, role-aware `ADMINISTRATION` nav visibility, Tamil grapheme-safe chart labels (`Intl.Segmenter`), and `aria-live="polite"` save/copy status regions.
- **Deferred to Phase 12C/12D:** Rank-reversal slopegraph (`Comparison Lab`), tablet slide-over District Intelligence Drawer (`Explorer`), Dashboard chart-to-table cross-filtering, and AI bounded-context inspector.
