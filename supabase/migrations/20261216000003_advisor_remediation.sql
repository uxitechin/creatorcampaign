-- =========================================================================
-- CREATORS CAMPAIGN — SUPABASE ADVISOR REMEDIATION
-- 1. Restrict SECURITY DEFINER trigger functions from RPC execution.
-- 2. Revoke anon RPC execution on RLS helper functions.
-- 3. Add covering indexes on remaining foreign keys.
-- =========================================================================

REVOKE EXECUTE ON FUNCTION public.enforce_campaign_status_guard() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_campaign_counters_and_notify() FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.my_publisher_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_publisher_id() TO authenticated, service_role;

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_applications_creator ON public.campaign_applications(creator_id);
