-- Performance composite & partial indexes for CREATORS CAMPAIGN Admin & Owner queries
-- Additive & non-destructive

CREATE INDEX IF NOT EXISTS idx_campaigns_pending_created
  ON public.campaigns (created_at DESC)
  WHERE status = 'PENDING_APPROVAL';

CREATE INDEX IF NOT EXISTS idx_applications_applied_at_desc
  ON public.campaign_applications (applied_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, created_at DESC)
  WHERE is_read = false;

CREATE INDEX IF NOT EXISTS idx_profiles_role_active
  ON public.profiles (role, is_active, is_suspended);
