# Design System — MEIPORUL AI

## 1. Color Palette & Semantic Tokens (`src/app/globals.css`)

- **Primary Brand Colors:** Deep Navy (`#0B192C`), Teal (`#087F8C`), Off-white (`#F7F8FA`), Amber (`#D97706`), Slate (`#64748B`).
- **Themes:** Complete `:root` (light) and `.dark` (dark) token sets for `--bg-canvas`, `--bg-surface`, `--bg-elevated`, `--text-primary`, `--text-secondary`, `--text-muted`, `--border-default`, `--action-primary`, `--focus-ring`, and `--status-*`.
- **Non-Judgmental Map/Chart Palette:** Uses sequential Teal-Slate-Navy scales (`--map-1`..`--map-5`) and never uses red/green to label districts as dangerous or safe.

## 2. Typography & Motion

- **Fonts:** `Plus Jakarta Sans` (English) and `Noto Sans Tamil` (Tamil) with local system fallbacks so production builds succeed offline without external font-service failures.
- **Numerical Formatting:** `.tabular-nums` (`font-variant-numeric: tabular-nums`) on all metric cards, tables, and sliders.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables smooth scroll and collapses animation/transition durations.
