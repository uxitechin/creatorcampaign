-- Performance composite indexes and single-round-trip dashboard stats RPCs.

CREATE INDEX IF NOT EXISTS idx_campaigns_owner_created
  ON public.campaigns (owner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaigns_publisher_created
  ON public.campaigns (publisher_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_applications_owner_applied
  ON public.campaign_applications (owner_id, applied_at DESC);

CREATE INDEX IF NOT EXISTS idx_applications_owner_status_applied
  ON public.campaign_applications (owner_id, status, applied_at DESC);

CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS jsonb
LANGUAGE sql
STABLE
AS $function$
  SELECT jsonb_build_object(
    'totalOwners', (SELECT COUNT(*)::INT FROM public.publisher_profiles),
    'activeOwners', (
      SELECT COUNT(*)::INT
      FROM public.publisher_profiles pp
      JOIN public.profiles p ON p.id = pp.user_id
      WHERE p.is_active = TRUE
    ),
    'totalCampaigns', (SELECT COUNT(*)::INT FROM public.campaigns),
    'publishedCampaigns', (
      SELECT COUNT(*)::INT FROM public.campaigns WHERE status = 'PUBLISHED'
    ),
    'pendingApprovalsCount', (
      SELECT COUNT(*)::INT FROM public.campaigns WHERE status = 'PENDING_APPROVAL'
    ),
    'totalApplications', (SELECT COUNT(*)::INT FROM public.campaign_applications),
    'acceptedApplications', (
      SELECT COUNT(*)::INT FROM public.campaign_applications WHERE status = 'ACCEPTED'
    )
  );
$function$;

REVOKE ALL ON FUNCTION public.get_admin_dashboard_stats() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats() TO service_role;

CREATE OR REPLACE FUNCTION public.get_owner_dashboard_stats(p_owner_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
AS $function$
  WITH camp AS (
    SELECT
      COUNT(*)::INT AS total_campaigns,
      COUNT(*) FILTER (WHERE status = 'DRAFT')::INT AS draft_count,
      COUNT(*) FILTER (WHERE status = 'PENDING_APPROVAL')::INT AS pending_count,
      COUNT(*) FILTER (WHERE status = 'PUBLISHED')::INT AS published_count,
      COUNT(*) FILTER (WHERE status = 'COMPLETED')::INT AS completed_count
    FROM public.campaigns
    WHERE owner_id = p_owner_id OR publisher_id = p_owner_id
  ),
  apps AS (
    SELECT
      COUNT(*)::INT AS total_applications,
      COUNT(*) FILTER (WHERE status = 'SUBMITTED')::INT AS new_submissions_count,
      COUNT(*) FILTER (WHERE status = 'ACCEPTED')::INT AS selected_count,
      COALESCE(
        SUM(COALESCE(expected_charges, campaign_budget, 0)) FILTER (WHERE status = 'ACCEPTED'),
        0
      )::NUMERIC AS committed_budget
    FROM public.campaign_applications
    WHERE owner_id = p_owner_id
  )
  SELECT jsonb_build_object(
    'totalCampaigns', camp.total_campaigns,
    'draftCount', camp.draft_count,
    'pendingCount', camp.pending_count,
    'publishedCount', camp.published_count,
    'completedCount', camp.completed_count,
    'totalApplications', apps.total_applications,
    'newSubmissionsCount', apps.new_submissions_count,
    'selectedCount', apps.selected_count,
    'committedBudget', apps.committed_budget
  )
  FROM camp, apps;
$function$;

REVOKE ALL ON FUNCTION public.get_owner_dashboard_stats(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_owner_dashboard_stats(uuid) TO service_role;
