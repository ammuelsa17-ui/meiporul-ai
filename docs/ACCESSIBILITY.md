# Accessibility Practices — MEIPORUL AI

- **Skip Navigation:** Both `LandingPage` and `AppShell` provide skip-to-content links (`#main-content`, `#shell-main`).
- **Keyboard & Focus:** Visible 2px `--focus-ring` outlines via `:focus-visible`, `Escape` key closes the mobile navigation drawer (`role="dialog"`, `aria-modal="true"`), and all interactive controls use native `<button>`, `<a>`, or `<input>` elements with explicit labels.
- **Semantic Structure:** Proper `<header>`, `<nav aria-label="...">`, `<main>`, `<footer>`, and `<table>` with `scope="col"` and `sr-only` captions.
- **Reduced Motion:** Global `@media (prefers-reduced-motion: reduce)` rule in `src/app/globals.css`.
- **Browser Audit Status:** Automated `axe-core` / Playwright browser verification has **not** been executed in this environment (reported as unverified).
