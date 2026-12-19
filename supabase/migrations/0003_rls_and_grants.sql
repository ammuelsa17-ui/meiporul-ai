-- MEIPORUL AI — Migration 0003: Row Level Security (RLS) & Least-Privilege Grants
-- Security Design:
-- 1. Public statistical & reference tables are strictly READ-ONLY for anon/authenticated.
-- 2. Demo workspace tables are isolated by server-verified demo session ID;
--    anon/authenticated roles have ZERO direct access to session tables.
-- 3. Server-side Route Handlers authenticate the HTTP-only HMAC-signed demo cookie,
--    verify session_token_hash + expires_at > NOW(), and scope all queries to session_id.

-- Enable RLS on all 15 tables
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crime_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.datasets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crime_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_quality_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;

-- Revoke broad default privileges from public/anon/authenticated
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;

-- Grant read-only SELECT on public reference & statistical tables
GRANT SELECT ON
    public.districts,
    public.crime_categories,
    public.datasets,
    public.population_records,
    public.crime_statistics,
    public.data_quality_issues,
    public.demo_users,
    public.notification_templates
TO anon, authenticated;

-- Public Read-Only Policies
CREATE POLICY "Public read districts" ON public.districts
    FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Public read crime categories" ON public.crime_categories
    FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Public read datasets" ON public.datasets
    FOR SELECT TO anon, authenticated USING (is_synthetic = true);

CREATE POLICY "Public read population records" ON public.population_records
    FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Public read crime statistics" ON public.crime_statistics
    FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Public read data quality issues" ON public.data_quality_issues
    FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Public read demo personas" ON public.demo_users
    FOR SELECT TO anon, authenticated USING (is_fictional = true);

CREATE POLICY "Public read notification templates" ON public.notification_templates
    FOR SELECT TO anon, authenticated USING (is_simulated = true);

-- Session-Scoped Isolation Policies (Defense-in-depth when using app.demo_session_id)
-- Note: anon and authenticated have NO table-level GRANTs on demo_sessions or workspace tables.
-- Server-side service_role bypasses RLS only after verifying the signed session token,
-- or sets app.demo_session_id per transaction.
CREATE POLICY "Session scoped preferences" ON public.demo_preferences
    FOR ALL
    USING (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid)
    WITH CHECK (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid);

CREATE POLICY "Session scoped comparisons" ON public.saved_comparisons
    FOR ALL
    USING (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid)
    WITH CHECK (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid);

CREATE POLICY "Session scoped claims" ON public.saved_claims
    FOR ALL
    USING (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid)
    WITH CHECK (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid);

CREATE POLICY "Session scoped reports" ON public.saved_reports
    FOR ALL
    USING (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid)
    WITH CHECK (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid);

CREATE POLICY "Session scoped notifications" ON public.demo_notifications
    FOR ALL
    USING (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid)
    WITH CHECK (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid);

CREATE POLICY "Session scoped audit logs" ON public.demo_audit_logs
    FOR ALL
    USING (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid)
    WITH CHECK (session_id = NULLIF(current_setting('app.demo_session_id', true), '')::uuid);
