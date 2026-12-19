# Demo Administrator Console — MEIPORUL AI

Location: `src/app/[locale]/admin/page.tsx`, `src/app/api/v1/demo/admin/*`

- **Server-Enforced `DEMO_ADMIN` Only:** Returns `403` for all non-admin personas.
- **Capabilities:** Current workspace summary counts, read-only synthetic dataset & quality issue inspection, simulated notification preview generator, safe workspace audit trail (zero secrets/tokens/IPs), and current-workspace reset.
