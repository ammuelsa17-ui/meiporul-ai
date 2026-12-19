# UI & Route Architecture — MEIPORUL AI

## 1. Component Library (`src/components/`)

- `brand/BrandLogo.tsx` & `src/app/icon.svg`: Original SVG geometric mark (evidence & interconnected nodes) without government seal imitation.
- `ui/`: `Button`, `Card`, `Badge`, `MetricCard`, `WarningPanel`, `DemoBanner`, `EvidenceCard`, `DataTable`, `SkeletonLoader`, `EmptyState`, `ErrorState`, `LanguageSwitcher`, `ThemeToggle`.
- `landing/`: `LandingPage` (Server Component wired to `getDashboardOverview`) and `InteractiveReversalDemo` (Client Component wired to `compareDistricts` + `explainDistrictComparison`).
- `shell/`: `AppShell` (collapsible desktop sidebar + accessible mobile drawer + top bar) and `PhasePlaceholder` for upcoming phase modules.

## 2. Localized Routes (`src/app/[locale]/`)

All 15 localized routes validate `locale` (`en` | `ta`):
`/`, `/dashboard`, `/explorer`, `/compare`, `/validate`, `/insights`, `/workspace`, `/reports`, `/notifications`, `/methodology`, `/settings`, `/demo`, `/admin`, `/privacy`, `/terms`.
