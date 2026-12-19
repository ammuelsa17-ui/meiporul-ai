# Notification Centre & Simulation — MEIPORUL AI

Location: `src/app/[locale]/notifications/page.tsx`, `src/app/api/v1/notifications/*`

- **In-App Notifications:** Generated from valid demo events (session start, reversal comparison saved, claim saved, admin simulation) with idempotency keys preventing duplicates.
- **Simulated External Channels:** Email (`@meiporul.example`), SMS (`+91-00000-00000`), and Push previews are strictly labeled `SIMULATED` / `PREVIEW_GENERATED`. Zero external SMTP/SMS/FCM providers are integrated.
