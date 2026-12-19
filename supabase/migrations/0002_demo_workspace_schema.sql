-- MEIPORUL AI — Migration 0002: Demo Identity & Isolated Workspace Entities
-- Strictly fictional personas and temporary session-scoped records.

-- 7. Fictional Demo Personas
CREATE TABLE IF NOT EXISTS public.demo_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    persona_code VARCHAR(32) NOT NULL UNIQUE,
    fictional_display_name VARCHAR(120) NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('citizen', 'researcher', 'journalist', 'admin')),
    avatar_reference VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    is_fictional BOOLEAN NOT NULL DEFAULT TRUE CHECK (is_fictional = TRUE),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Temporary Server-Issued Demo Sessions
CREATE TABLE IF NOT EXISTS public.demo_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    persona_id UUID NOT NULL REFERENCES public.demo_users(id) ON DELETE RESTRICT,
    session_token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_demo_session_expiry CHECK (expires_at > created_at)
);

-- 9. Session-Scoped Preferences
CREATE TABLE IF NOT EXISTS public.demo_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL UNIQUE REFERENCES public.demo_sessions(id) ON DELETE CASCADE,
    locale VARCHAR(8) NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'ta')),
    theme VARCHAR(16) NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
    notification_preferences JSONB NOT NULL DEFAULT '{"in_app": true, "email_preview": false, "sms_preview": false, "push_preview": false}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Session-Scoped Saved Comparisons
CREATE TABLE IF NOT EXISTS public.saved_comparisons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.demo_sessions(id) ON DELETE CASCADE,
    dataset_id UUID NOT NULL REFERENCES public.datasets(id) ON DELETE CASCADE,
    title VARCHAR(160) NOT NULL,
    comparison_parameters JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Session-Scoped Saved Claims
CREATE TABLE IF NOT EXISTS public.saved_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.demo_sessions(id) ON DELETE CASCADE,
    dataset_id UUID NOT NULL REFERENCES public.datasets(id) ON DELETE CASCADE,
    claim_parameters JSONB NOT NULL,
    verdict VARCHAR(32) NOT NULL CHECK (verdict IN ('SUPPORTED', 'CONTRADICTED', 'MISLEADING', 'INSUFFICIENT_EVIDENCE', 'NOT_VERIFIABLE')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Session-Scoped Saved Reports
CREATE TABLE IF NOT EXISTS public.saved_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.demo_sessions(id) ON DELETE CASCADE,
    dataset_id UUID NOT NULL REFERENCES public.datasets(id) ON DELETE CASCADE,
    report_metadata JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Session-Scoped Simulated Notifications
CREATE TABLE IF NOT EXISTS public.demo_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.demo_sessions(id) ON DELETE CASCADE,
    notification_type VARCHAR(48) NOT NULL,
    title VARCHAR(160) NOT NULL,
    message TEXT NOT NULL,
    channel VARCHAR(24) NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app', 'email_preview', 'sms_preview', 'push_preview')),
    is_simulated BOOLEAN NOT NULL DEFAULT TRUE CHECK (is_simulated = TRUE),
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Session-Scoped Demo Audit Logs (No raw personal queries)
CREATE TABLE IF NOT EXISTS public.demo_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.demo_sessions(id) ON DELETE CASCADE,
    action_code VARCHAR(64) NOT NULL,
    status VARCHAR(24) NOT NULL CHECK (status IN ('success', 'warning', 'denied', 'error')),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Simulated Notification Templates
CREATE TABLE IF NOT EXISTS public.notification_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel VARCHAR(24) NOT NULL CHECK (channel IN ('in_app', 'email_preview', 'sms_preview', 'push_preview')),
    template_code VARCHAR(64) NOT NULL UNIQUE,
    subject_en VARCHAR(160) NOT NULL,
    subject_ta VARCHAR(200) NOT NULL,
    template_content_en TEXT NOT NULL,
    template_content_ta TEXT NOT NULL,
    is_simulated BOOLEAN NOT NULL DEFAULT TRUE CHECK (is_simulated = TRUE),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for Session-Scoped Queries & Expiration Cleanup
CREATE INDEX IF NOT EXISTS idx_demo_sessions_expires_at
    ON public.demo_sessions (expires_at);

CREATE INDEX IF NOT EXISTS idx_saved_comparisons_session
    ON public.saved_comparisons (session_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_saved_claims_session
    ON public.saved_claims (session_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_saved_reports_session
    ON public.saved_reports (session_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_demo_notifications_session_unread
    ON public.demo_notifications (session_id, read_at);

CREATE INDEX IF NOT EXISTS idx_demo_audit_logs_session
    ON public.demo_audit_logs (session_id, created_at DESC);

-- Cleanup Function for Expired Demo Sessions (Cascades to all session-owned data)
CREATE OR REPLACE FUNCTION public.cleanup_expired_demo_sessions()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.demo_sessions
    WHERE expires_at < NOW();

    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;
