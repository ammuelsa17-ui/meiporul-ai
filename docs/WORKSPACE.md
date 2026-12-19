# Saved Workspace Architecture — MEIPORUL AI

Location: `src/app/[locale]/workspace/page.tsx`, `src/app/api/v1/workspace/*`

- **Session-Scoped Storage:** Saved comparisons (max `25`), saved structured claims (max `25`), and notifications (max `50`) are strictly isolated by server-verified `sessionId`.
- **No Raw NL Persistence:** Saved claims store only validated structured parameters, verdict, and evidence IDs.
- **Local Demo Limitation:** In local synthetic mode, workspace data is stored in server memory and clears on server restart.
- **Caching Policy:** All workspace and demo endpoints return `Cache-Control: private, no-store`.
