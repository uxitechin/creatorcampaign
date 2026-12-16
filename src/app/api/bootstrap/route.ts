import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthContext } from '@/lib/supabase/auth-helpers';

export async function GET() {
  try {
    const admin = createAdminClient();
    const ctx = await getAuthContext();

    const { data: platformSettings } = await admin
      .from('platform_settings')
      .select('*')
      .eq('id', 'global_settings')
      .maybeSingle();

    if (!ctx) {
      // Unauthenticated visitor: return only active public campaigns and public platform settings
      const { data: publicCampaigns } = await admin
        .from('campaigns')
        .select('*, publisher:publisher_profiles(*)')
        .eq('status', 'ACTIVE')
        .order('created_at', { ascending: false });

      return NextResponse.json({
        authenticated: false,
        currentUser: null,
        creatorProfile: null,
        publisherProfile: null,
        campaigns: publicCampaigns || [],
        applications: [],
        notifications: [],
        followerHistory: [],
        savedCampaigns: [],
        activities: [],
        creatorSettings: null,
        invitations: [],
        statusHistory: [],
        allCreators: [],
        allUsers: [],
        auditLogs: [],
        moderationReports: [],
        platformSettings,
      });
    }

    const { profile, creatorProfile, publisherProfile } = ctx;

    // Fetch campaigns based on role
    let campaignsQuery = admin
      .from('campaigns')
      .select('*, publisher:publisher_profiles(*)')
      .order('created_at', { ascending: false });

    if (profile.role === 'CREATOR') {
      campaignsQuery = campaignsQuery.eq('status', 'ACTIVE');
    } else if (profile.role === 'PUBLISHER' && publisherProfile) {
      campaignsQuery = campaignsQuery.or(`status.eq.ACTIVE,publisher_id.eq.${publisherProfile.id}`);
    }

    const { data: campaigns } = await campaignsQuery;

    // Fetch notifications for current user
    const { data: notifications } = await admin
      .from('notifications')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(50);

    let applications: unknown[] = [];
    let invitations: unknown[] = [];
    let followerHistory: unknown[] = [];
    let savedCampaigns: string[] = [];
    let activities: unknown[] = [];
    let creatorSettings: unknown = null;
    let statusHistory: unknown[] = [];
    let allCreators: unknown[] = [];
    let allUsers: unknown[] = [];
    let auditLogs: unknown[] = [];
    let moderationReports: unknown[] = [];

    if (profile.role === 'CREATOR' && creatorProfile) {
      const [appsRes, invRes, savedRes, actRes, settingsRes] = await Promise.all([
        admin
          .from('campaign_applications')
          .select('*, campaign:campaigns(*)')
          .eq('creator_id', creatorProfile.id)
          .order('applied_at', { ascending: false }),
        admin
          .from('campaign_invitations')
          .select('*, campaign:campaigns(*)')
          .eq('creator_id', creatorProfile.id)
          .order('created_at', { ascending: false }),
        admin
          .from('saved_campaigns')
          .select('campaign_id')
          .eq('creator_id', creatorProfile.id),
        admin
          .from('creator_activities')
          .select('*')
          .eq('creator_id', creatorProfile.id)
          .order('timestamp', { ascending: false })
          .limit(30),
        admin
          .from('creator_settings')
          .select('*')
          .eq('creator_id', creatorProfile.id)
          .maybeSingle(),
      ]);

      applications = appsRes.data || [];
      invitations = invRes.data || [];
      savedCampaigns = (savedRes.data || []).map((r: { campaign_id: string }) => r.campaign_id);
      activities = actRes.data || [];
      creatorSettings = settingsRes.data || null;

      const socialIds = (creatorProfile.social_accounts || []).map((s) => s.id);
      if (socialIds.length > 0) {
        const { data: fh } = await admin
          .from('follower_history')
          .select('*')
          .in('social_account_id', socialIds)
          .order('recorded_at', { ascending: false });
        followerHistory = fh || [];
      }
    } else if (profile.role === 'PUBLISHER' && publisherProfile) {
      const myCampaignIds = (campaigns || [])
        .filter((c: { publisher_id: string }) => c.publisher_id === publisherProfile.id)
        .map((c: { id: string }) => c.id);

      const [appsRes, invRes, creatorsRes] = await Promise.all([
        myCampaignIds.length > 0
          ? admin
              .from('campaign_applications')
              .select('*, campaign:campaigns(*), creator:creator_profiles(*, user:profiles(*), social_accounts:creator_social_accounts(*))')
              .in('campaign_id', myCampaignIds)
              .order('applied_at', { ascending: false })
          : Promise.resolve({ data: [] }),
        admin
          .from('campaign_invitations')
          .select('*, campaign:campaigns(*), creator:creator_profiles(*, user:profiles(*), social_accounts:creator_social_accounts(*))')
          .eq('invited_by', publisherProfile.id)
          .order('created_at', { ascending: false }),
        admin
          .from('creator_profiles')
          .select('*, user:profiles(*), social_accounts:creator_social_accounts(*)')
          .order('created_at', { ascending: false }),
      ]);

      applications = appsRes.data || [];
      invitations = invRes.data || [];
      allCreators = creatorsRes.data || [];
    } else if (profile.role === 'SUPER_ADMIN') {
      const [appsRes, invRes, creatorsRes, usersRes, logsRes, reportsRes, histRes] = await Promise.all([
        admin
          .from('campaign_applications')
          .select('*, campaign:campaigns(*), creator:creator_profiles(*, user:profiles(*), social_accounts:creator_social_accounts(*))')
          .order('applied_at', { ascending: false }),
        admin
          .from('campaign_invitations')
          .select('*, campaign:campaigns(*)')
          .order('created_at', { ascending: false }),
        admin
          .from('creator_profiles')
          .select('*, user:profiles(*), social_accounts:creator_social_accounts(*)')
          .order('created_at', { ascending: false }),
        admin.from('profiles').select('*').order('created_at', { ascending: false }),
        admin.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(100),
        admin.from('moderation_reports').select('*').order('created_at', { ascending: false }),
        admin.from('application_status_history').select('*').order('timestamp', { ascending: false }).limit(100),
      ]);

      applications = appsRes.data || [];
      invitations = invRes.data || [];
      allCreators = creatorsRes.data || [];
      allUsers = usersRes.data || [];
      auditLogs = logsRes.data || [];
      moderationReports = reportsRes.data || [];
      statusHistory = histRes.data || [];
    }

    return NextResponse.json({
      authenticated: true,
      currentUser: profile,
      creatorProfile,
      publisherProfile,
      campaigns: campaigns || [],
      applications,
      notifications: notifications || [],
      followerHistory,
      savedCampaigns,
      activities,
      creatorSettings,
      invitations,
      statusHistory,
      allCreators,
      allUsers,
      auditLogs,
      moderationReports,
      platformSettings,
    });
  } catch (error) {
    console.error('Bootstrap API error:', error);
    return NextResponse.json({ error: 'Failed to load workspace data.' }, { status: 500 });
  }
}
