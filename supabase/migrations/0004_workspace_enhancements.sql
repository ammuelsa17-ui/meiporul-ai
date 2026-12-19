-- MEIPORUL AI — Migration 0004: Workspace Preferences & Notification Idempotency Enhancements
-- Preserves all existing RLS policies from 0003_rls_and_grants.sql.

ALTER TABLE public.demo_preferences
    ADD COLUMN IF NOT EXISTS default_year INTEGER NOT NULL DEFAULT 2024
        CHECK (default_year BETWEEN 2021 AND 2025),
    ADD COLUMN IF NOT EXISTS default_category VARCHAR(64) NOT NULL DEFAULT 'ALL',
    ADD COLUMN IF NOT EXISTS default_metric VARCHAR(16) NOT NULL DEFAULT 'rate'
        CHECK (default_metric IN ('rate', 'cases'));

ALTER TABLE public.demo_notifications
    ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(160),
    ADD COLUMN IF NOT EXISTS simulation_status VARCHAR(32) NOT NULL DEFAULT 'SIMULATED'
        CHECK (simulation_status IN ('SIMULATED', 'PREVIEW_GENERATED'));

CREATE UNIQUE INDEX IF NOT EXISTS ux_demo_notifications_session_idempotency
    ON public.demo_notifications (session_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL;

-- Ensure server-side service_role retains explicit table/function privileges
-- after 0003_rls_and_grants.sql revoked broad PUBLIC defaults.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_demo_sessions() TO service_role;
