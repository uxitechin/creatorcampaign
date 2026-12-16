'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase/client';
import { calculateProfileCompletion } from '@/lib/profile-completion';
import {
  Profile,
  CreatorProfile,
  PublisherProfile,
  Campaign,
  CampaignApplication,
  NotificationItem,
  FollowerHistory,
  ApplicationStatus,
  ActivityItem,
  CreatorSettings,
  PublisherType,
  CampaignInvitation,
  ApplicationStatusHistory,
  AuditLog,
  ModerationReport,
  PlatformSettings,
  UserRole,
} from '@/types';

export { calculateProfileCompletion };

const EMPTY_PROFILE: Profile = {
  id: '',
  email: '',
  full_name: 'Guest User',
  display_name: 'Guest',
  avatar_url: null,
  phone: null,
  city: null,
  bio: null,
  role: 'CREATOR',
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const EMPTY_CREATOR_PROFILE: CreatorProfile = {
  id: '',
  user_id: '',
  categories: [],
  languages: [],
  expected_price_min: 0,
  expected_price_max: 0,
  contact_preferences: 'In-Platform / WhatsApp',
  profile_completion_percentage: 0,
  social_accounts: [],
};

const EMPTY_PUBLISHER_PROFILE: PublisherProfile = {
  id: '',
  user_id: '',
  organization_name: 'Publisher Workspace',
  publisher_type: 'BRAND',
  verified: false,
};

const INITIAL_SETTINGS: CreatorSettings = {
  profile_visibility: 'PUBLIC',
  show_phone_to_accepted: true,
  email_notifications_applications: true,
  email_notifications_campaigns: true,
  email_digest: 'DAILY',
};

const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  platform_name: 'CreatorCollab',
  campaign_moderation_enabled: true,
  allow_creator_registration: true,
  allow_publisher_registration: true,
  default_campaign_visibility: 'PUBLIC',
  allowed_platforms: ['INSTAGRAM', 'YOUTUBE'],
  min_payout_amount: 500,
  maintenance_mode: false,
};

interface AuthResult {
  success: boolean;
  message?: string;
  needsConfirmation?: boolean;
  role?: UserRole;
}

interface AppContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  currentUser: Profile;
  switchRole: (role: UserRole) => void;
  creatorProfile: CreatorProfile;
  publisherProfile: PublisherProfile;
  campaigns: Campaign[];
  applications: CampaignApplication[];
  notifications: NotificationItem[];
  followerHistory: FollowerHistory[];
  savedCampaigns: string[];
  activities: ActivityItem[];
  creatorSettings: CreatorSettings;
  invitations: CampaignInvitation[];
  statusHistory: ApplicationStatusHistory[];
  auditLogs: AuditLog[];
  moderationReports: ModerationReport[];
  platformSettings: PlatformSettings;
  allCreators: CreatorProfile[];
  allUsers: Profile[];
  refreshData: () => Promise<void>;
  updateInvitationStatus: (invitationId: string, status: CampaignInvitation['status']) => Promise<void>;
  logAuditEvent: (
    action: string,
    entityType: AuditLog['entity_type'],
    entityId: string,
    prev?: string | null,
    next?: string | null,
    reason?: string | null
  ) => Promise<void>;
  approveCampaign: (campaignId: string) => Promise<void>;
  rejectCampaign: (campaignId: string, reason: string) => Promise<void>;
  suspendUser: (userId: string, reason: string) => Promise<void>;
  restoreUser: (userId: string) => Promise<void>;
  resolveModerationReport: (reportId: string, status: ModerationReport['status'], notes?: string) => Promise<void>;
  updatePlatformSettings: (settings: Partial<PlatformSettings>) => Promise<void>;
  updateUserAdminNotes: (userId: string, notes: string) => Promise<void>;
  registerPublisher: (
    fullName: string,
    email: string,
    orgName: string,
    type: PublisherType,
    password?: string
  ) => Promise<AuthResult>;
  duplicateCampaign: (campaignId: string) => Promise<string>;
  inviteCreatorToCampaign: (campaignId: string, creatorId: string) => Promise<void>;
  exportApplicantsCSV: (campaignId?: string) => void;
  toggleSaveCampaign: (campaignId: string) => Promise<boolean>;
  addSocialAccount: (
    platform: 'INSTAGRAM' | 'YOUTUBE',
    handle: string,
    profileUrl: string,
    followers: number,
    reach: number
  ) => Promise<void>;
  removeSocialAccount: (accountId: string) => Promise<void>;
  updateFollowerCount: (
    platform: 'INSTAGRAM' | 'YOUTUBE',
    count: number,
    reach: number,
    screenshotUrl?: string
  ) => Promise<void>;
  updateCreatorProfile: (data: Partial<CreatorProfile> & Partial<Profile>) => Promise<void>;
  updatePublisherProfile: (data: Partial<PublisherProfile> & Partial<Profile>) => Promise<void>;
  updateCreatorSettings: (settings: Partial<CreatorSettings>) => Promise<void>;
  loginUser: (email: string, passwordOrRole?: string, expectedRole?: UserRole) => Promise<AuthResult>;
  loginWithGoogle: (role: 'CREATOR' | 'PUBLISHER', nextPath: string) => Promise<AuthResult>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  registerCreator: (fullName: string, email: string, password?: string) => Promise<AuthResult>;
  verifySignupOtp: (email: string, token: string) => Promise<AuthResult>;
  resendSignupOtp: (email: string) => Promise<AuthResult>;
  logoutUser: () => Promise<void>;
  createCampaign: (campaign: Omit<Campaign, 'id' | 'created_at' | 'updated_at' | 'publisher_id'>) => Promise<string>;
  updateCampaignStatus: (campaignId: string, status: Campaign['status']) => Promise<void>;
  applyForCampaign: (
    campaignId: string,
    pitch: string,
    quotePrice: number
  ) => Promise<{ success: boolean; message: string }>;
  withdrawApplication: (applicationId: string) => Promise<void>;
  updateApplicationStatus: (applicationId: string, status: ApplicationStatus, notes?: string) => Promise<void>;
  markNotificationAsRead: (id: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  uploadFile: (file: File, bucket: 'avatars' | 'verifications' | 'campaign-briefs') => Promise<string | null>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

async function postJson<T = Record<string, unknown>>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.message || 'Request failed');
  }
  return data as T;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<Profile>(EMPTY_PROFILE);
  const [creatorProfile, setCreatorProfile] = useState<CreatorProfile>(EMPTY_CREATOR_PROFILE);
  const [publisherProfile, setPublisherProfile] = useState<PublisherProfile>(EMPTY_PUBLISHER_PROFILE);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [applications, setApplications] = useState<CampaignApplication[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [followerHistory, setFollowerHistory] = useState<FollowerHistory[]>([]);
  const [savedCampaigns, setSavedCampaigns] = useState<string[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [creatorSettings, setCreatorSettings] = useState<CreatorSettings>(INITIAL_SETTINGS);
  const [invitations, setInvitations] = useState<CampaignInvitation[]>([]);
  const [statusHistory, setStatusHistory] = useState<ApplicationStatusHistory[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [moderationReports, setModerationReports] = useState<ModerationReport[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [allCreators, setAllCreators] = useState<CreatorProfile[]>([]);
  const [allUsers, setAllUsers] = useState<Profile[]>([]);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();

      setIsAuthenticated(Boolean(data.authenticated));
      setCurrentUser(data.currentUser || EMPTY_PROFILE);
      setCreatorProfile(data.creatorProfile || EMPTY_CREATOR_PROFILE);
      setPublisherProfile(data.publisherProfile || EMPTY_PUBLISHER_PROFILE);
      setCampaigns(data.campaigns || []);
      setApplications(data.applications || []);
      setNotifications(data.notifications || []);
      setFollowerHistory(data.followerHistory || []);
      setSavedCampaigns(data.savedCampaigns || []);
      setActivities(data.activities || []);
      setCreatorSettings(data.creatorSettings || INITIAL_SETTINGS);
      setInvitations(data.invitations || []);
      setStatusHistory(data.statusHistory || []);
      setAllCreators(data.allCreators || []);
      setAllUsers(data.allUsers || []);
      setAuditLogs(data.auditLogs || []);
      setModerationReports(data.moderationReports || []);
      if (data.platformSettings) setPlatformSettings(data.platformSettings);
    } catch (err) {
      console.error('Failed to bootstrap state:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshData();
    }, 0);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refreshData();
    });
    return () => {
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [refreshData]);

  const switchRole = () => {
    // Role switching is now governed strictly by authenticated Supabase user roles.
  };

  const loginUser = async (
    email: string,
    passwordOrRole?: string,
    expectedRole?: UserRole
  ): Promise<AuthResult> => {
    const password = passwordOrRole || '';
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error || !data.user) {
      return { success: false, message: error?.message || 'Invalid login credentials.' };
    }

    const res = await fetch('/api/bootstrap', { cache: 'no-store' });
    const boot = await res.json();
    const profile: Profile | null = boot.currentUser || null;

    if (!profile) {
      await supabase.auth.signOut();
      return { success: false, message: 'Account profile not found.' };
    }

    if (profile.is_suspended || !profile.is_active) {
      await supabase.auth.signOut();
      return {
        success: false,
        message: profile.suspension_reason
          ? `Account suspended: ${profile.suspension_reason}`
          : 'Your account is currently suspended.',
      };
    }

    if (expectedRole && profile.role !== expectedRole && profile.role !== 'SUPER_ADMIN') {
      await supabase.auth.signOut();
      return {
        success: false,
        message: `This account is registered as ${profile.role}. Please sign in via the ${profile.role.toLowerCase()} portal.`,
      };
    }

    await refreshData();
    return { success: true, role: profile.role };
  };

  const loginWithGoogle = async (
    role: 'CREATOR' | 'PUBLISHER',
    nextPath: string
  ): Promise<AuthResult> => {
    const origin = window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${origin}/auth/callback?role=${role}&next=${encodeURIComponent(nextPath)}`,
      },
    });
    if (error) {
      return { success: false, message: error.message };
    }
    return { success: true };
  };

  const sendPasswordReset = async (email: string): Promise<AuthResult> => {
    const origin = window.location.origin;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/creator/login`,
    });
    if (error) return { success: false, message: error.message };
    return { success: true, message: 'Password reset link sent to your email.' };
  };

  const registerCreator = async (
    fullName: string,
    email: string,
    password = ''
  ): Promise<AuthResult> => {
    const origin = window.location.origin;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: 'CREATOR',
        },
        emailRedirectTo: `${origin}/auth/callback?role=CREATOR&next=/creator/dashboard`,
      },
    });

    if (error) {
      return { success: false, message: error.message };
    }

    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        success: false,
        message: 'An account with this email already exists. Please sign in instead.',
      };
    }

    if (!data.session) {
      return {
        success: true,
        needsConfirmation: true,
        message: 'Verification OTP sent to your email. Enter the 6-digit code below to activate your account.',
      };
    }

    await refreshData();
    return { success: true, role: 'CREATOR' };
  };

  const registerPublisher = async (
    fullName: string,
    email: string,
    orgName: string,
    type: PublisherType,
    password = ''
  ): Promise<AuthResult> => {
    const origin = window.location.origin;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: 'PUBLISHER',
          organization_name: orgName,
          publisher_type: type,
        },
        emailRedirectTo: `${origin}/auth/callback?role=PUBLISHER&next=/publisher/dashboard`,
      },
    });

    if (error) {
      return { success: false, message: error.message };
    }

    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        success: false,
        message: 'An account with this email already exists. Please sign in instead.',
      };
    }

    if (!data.session) {
      return {
        success: true,
        needsConfirmation: true,
        message: 'Verification OTP sent to your email. Enter the 6-digit code below to activate your publisher account.',
      };
    }

    await refreshData();
    return { success: true, role: 'PUBLISHER' };
  };

  const verifySignupOtp = async (email: string, token: string): Promise<AuthResult> => {
    const cleanToken = token.trim();
    if (!cleanToken) {
      return { success: false, message: 'Please enter the verification code from your email.' };
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token: cleanToken,
      type: 'signup',
    });

    if (error || !data.session) {
      return { success: false, message: error?.message || 'Invalid or expired OTP code.' };
    }

    await refreshData();
    const res = await fetch('/api/bootstrap', { cache: 'no-store' });
    const boot = await res.json();
    const role: UserRole = boot.currentUser?.role || 'CREATOR';
    return { success: true, role };
  };

  const resendSignupOtp = async (email: string): Promise<AuthResult> => {
    const origin = window.location.origin;
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${origin}/auth/callback`,
      },
    });
    if (error) {
      return { success: false, message: error.message };
    }
    return { success: true, message: 'A new verification code has been sent to your email.' };
  };

  const logoutUser = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setCurrentUser(EMPTY_PROFILE);
    setCreatorProfile(EMPTY_CREATOR_PROFILE);
    setPublisherProfile(EMPTY_PUBLISHER_PROFILE);
    setApplications([]);
    setNotifications([]);
    setInvitations([]);
    setSavedCampaigns([]);
    setActivities([]);
  };

  const duplicateCampaign = async (campaignId: string): Promise<string> => {
    const { campaign } = await postJson<{ campaign: Campaign }>('/api/campaigns', {
      action: 'duplicate',
      campaignId,
    });
    setCampaigns((prev) => [campaign, ...prev]);
    return campaign.id;
  };

  const inviteCreatorToCampaign = async (campaignId: string, creatorId: string) => {
    const { invitation } = await postJson<{ invitation: CampaignInvitation }>('/api/invitations', {
      action: 'invite',
      campaignId,
      creatorId,
    });
    setInvitations((prev) => [invitation, ...prev.filter((i) => i.id !== invitation.id)]);
  };

  const updateInvitationStatus = async (
    invitationId: string,
    status: CampaignInvitation['status']
  ) => {
    await postJson('/api/invitations', { action: 'update_status', invitationId, status });
    setInvitations((prev) =>
      prev.map((inv) => (inv.id === invitationId ? { ...inv, status } : inv))
    );
  };

  const logAuditEvent = async (
    auditAction: string,
    entityType: AuditLog['entity_type'],
    entityId: string,
    prev?: string | null,
    next?: string | null,
    reason?: string | null
  ) => {
    try {
      const { log } = await postJson<{ log: AuditLog }>('/api/admin/actions', {
        action: 'log_audit',
        auditAction,
        entityType,
        entityId,
        prev,
        next,
        reason,
      });
      if (log) setAuditLogs((p) => [log, ...p]);
    } catch {
      // Non-admin callers ignore
    }
  };

  const approveCampaign = async (campaignId: string) => {
    const { campaign, log } = await postJson<{ campaign: Campaign; log: AuditLog }>(
      '/api/admin/actions',
      { action: 'approve_campaign', campaignId }
    );
    if (campaign) {
      setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? campaign : c)));
    }
    if (log) setAuditLogs((p) => [log, ...p]);
  };

  const rejectCampaign = async (campaignId: string, reason: string) => {
    const { campaign, log } = await postJson<{ campaign: Campaign; log: AuditLog }>(
      '/api/admin/actions',
      { action: 'reject_campaign', campaignId, reason }
    );
    if (campaign) {
      setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? campaign : c)));
    }
    if (log) setAuditLogs((p) => [log, ...p]);
  };

  const suspendUser = async (userId: string, reason: string) => {
    const { log } = await postJson<{ log: AuditLog }>('/api/admin/actions', {
      action: 'suspend_user',
      userId,
      reason,
    });
    setAllUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, is_active: false, is_suspended: true, suspension_reason: reason } : u
      )
    );
    if (log) setAuditLogs((p) => [log, ...p]);
  };

  const restoreUser = async (userId: string) => {
    const { log } = await postJson<{ log: AuditLog }>('/api/admin/actions', {
      action: 'restore_user',
      userId,
    });
    setAllUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, is_active: true, is_suspended: false, suspension_reason: null } : u
      )
    );
    if (log) setAuditLogs((p) => [log, ...p]);
  };

  const resolveModerationReport = async (
    reportId: string,
    status: ModerationReport['status'],
    notes?: string
  ) => {
    const { report, log } = await postJson<{ report: ModerationReport; log: AuditLog }>(
      '/api/admin/actions',
      { action: 'resolve_report', reportId, status, notes }
    );
    if (report) {
      setModerationReports((prev) => prev.map((r) => (r.id === reportId ? report : r)));
    }
    if (log) setAuditLogs((p) => [log, ...p]);
  };

  const updatePlatformSettings = async (settings: Partial<PlatformSettings>) => {
    const { settings: updated, log } = await postJson<{ settings: PlatformSettings; log: AuditLog }>(
      '/api/admin/actions',
      { action: 'update_settings', settings }
    );
    if (updated) setPlatformSettings(updated);
    if (log) setAuditLogs((p) => [log, ...p]);
  };

  const updateUserAdminNotes = async (userId: string, notes: string) => {
    const { log } = await postJson<{ log: AuditLog }>('/api/admin/actions', {
      action: 'update_user_notes',
      userId,
      notes,
    });
    setAllUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, admin_notes: notes } : u)));
    if (log) setAuditLogs((p) => [log, ...p]);
  };

  const exportApplicantsCSV = (campaignId?: string) => {
    const appsToExport = campaignId
      ? applications.filter((a) => a.campaign_id === campaignId)
      : applications.filter((a) =>
          campaigns.some((c) => c.id === a.campaign_id && c.publisher_id === publisherProfile.id)
        );

    if (appsToExport.length === 0) {
      alert('No applicants found to export.');
      return;
    }

    const headers = [
      'Applicant Name',
      'Handle',
      'Campaign Title',
      'Snapshot Followers',
      'Snapshot Reach',
      'Location',
      'Quoted Fee',
      'Status',
      'Applied Date',
    ];
    const rows = appsToExport.map((a) => {
      const camp = campaigns.find((c) => c.id === a.campaign_id);
      return [
        `"${a.snapshot_profile.full_name}"`,
        `"${a.snapshot_profile.handle}"`,
        `"${camp?.title || ''}"`,
        a.snapshot_followers,
        a.snapshot_reach,
        `"${a.snapshot_profile.city || ''}"`,
        a.creator_quote_price || a.snapshot_expected_price || 0,
        `"${a.status}"`,
        `"${new Date(a.applied_at).toLocaleDateString()}"`,
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `applicants_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleSaveCampaign = async (campaignId: string): Promise<boolean> => {
    const { saved } = await postJson<{ saved: boolean }>('/api/creator/saved', { campaignId });
    setSavedCampaigns((prev) =>
      saved ? [...new Set([...prev, campaignId])] : prev.filter((id) => id !== campaignId)
    );
    await refreshData();
    return saved;
  };

  const addSocialAccount = async (
    platform: 'INSTAGRAM' | 'YOUTUBE',
    handle: string,
    profileUrl: string,
    followers: number,
    reach: number
  ) => {
    await postJson('/api/creator/social', {
      action: 'add',
      platform,
      handle,
      profileUrl,
      followers,
      reach,
    });
    await refreshData();
  };

  const removeSocialAccount = async (accountId: string) => {
    await postJson('/api/creator/social', { action: 'remove', accountId });
    await refreshData();
  };

  const updateFollowerCount = async (
    platform: 'INSTAGRAM' | 'YOUTUBE',
    count: number,
    reach: number,
    screenshotUrl?: string
  ) => {
    await postJson('/api/creator/social', {
      action: 'update_stats',
      platform,
      count,
      reach,
      screenshotUrl,
    });
    await refreshData();
  };

  const updateCreatorProfile = async (data: Partial<CreatorProfile> & Partial<Profile>) => {
    const res = await postJson<{ profile: Profile; creatorProfile: CreatorProfile }>(
      '/api/creator/profile',
      data
    );
    if (res.profile) setCurrentUser(res.profile);
    if (res.creatorProfile) setCreatorProfile(res.creatorProfile);
    await refreshData();
  };

  const updatePublisherProfile = async (data: Partial<PublisherProfile> & Partial<Profile>) => {
    const res = await postJson<{ publisherProfile: PublisherProfile }>(
      '/api/publisher/profile',
      data
    );
    if (res.publisherProfile) setPublisherProfile(res.publisherProfile);
    await refreshData();
  };

  const updateCreatorSettings = async (newSettings: Partial<CreatorSettings>) => {
    const { settings } = await postJson<{ settings: CreatorSettings }>(
      '/api/creator/settings',
      newSettings
    );
    if (settings) setCreatorSettings(settings);
  };

  const createCampaign = async (
    campaignData: Omit<Campaign, 'id' | 'created_at' | 'updated_at' | 'publisher_id'>
  ): Promise<string> => {
    const { campaign } = await postJson<{ campaign: Campaign }>('/api/campaigns', {
      action: 'create',
      campaign: campaignData,
    });
    setCampaigns((prev) => [campaign, ...prev]);
    return campaign.id;
  };

  const updateCampaignStatus = async (campaignId: string, status: Campaign['status']) => {
    const { campaign } = await postJson<{ campaign: Campaign }>('/api/campaigns', {
      action: 'update_status',
      campaignId,
      status,
    });
    setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? campaign : c)));
  };

  const applyForCampaign = async (
    campaignId: string,
    pitch: string,
    quotePrice: number
  ): Promise<{ success: boolean; message: string }> => {
    if (!isAuthenticated) {
      return { success: false, message: 'Please sign in as a creator to apply for campaigns.' };
    }
    try {
      const res = await postJson<{
        success: boolean;
        message: string;
        application?: CampaignApplication;
      }>('/api/applications', {
        action: 'apply',
        campaignId,
        pitch,
        quotePrice,
      });
      if (res.application) {
        setApplications((prev) => [res.application!, ...prev]);
      }
      await refreshData();
      return { success: res.success, message: res.message };
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Failed to submit application.',
      };
    }
  };

  const withdrawApplication = async (applicationId: string) => {
    await postJson('/api/applications', { action: 'withdraw', applicationId });
    setApplications((prev) =>
      prev.map((a) => (a.id === applicationId ? { ...a, status: 'WITHDRAWN' as const } : a))
    );
  };

  const updateApplicationStatus = async (
    applicationId: string,
    status: ApplicationStatus,
    notes?: string
  ) => {
    await postJson('/api/applications', {
      action: 'update_status',
      applicationId,
      status,
      notes,
    });
    setApplications((prev) =>
      prev.map((a) =>
        a.id === applicationId
          ? { ...a, status, publisher_notes: notes !== undefined ? notes : a.publisher_notes }
          : a
      )
    );
  };

  const markNotificationAsRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    await postJson('/api/notifications/read', { id });
  };

  const markAllNotificationsAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await postJson('/api/notifications/read', { all: true });
  };

  const uploadFile = async (
    file: File,
    bucket: 'avatars' | 'verifications' | 'campaign-briefs'
  ): Promise<string | null> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('bucket', bucket);
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    if (!res.ok) return null;
    const data = await res.json();
    return data.url || null;
  };

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        currentUser,
        switchRole,
        creatorProfile,
        publisherProfile,
        campaigns,
        applications,
        notifications,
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
        refreshData,
        logAuditEvent,
        approveCampaign,
        rejectCampaign,
        suspendUser,
        restoreUser,
        resolveModerationReport,
        updatePlatformSettings,
        updateUserAdminNotes,
        updateInvitationStatus,
        registerPublisher,
        duplicateCampaign,
        inviteCreatorToCampaign,
        exportApplicantsCSV,
        toggleSaveCampaign,
        addSocialAccount,
        removeSocialAccount,
        updateFollowerCount,
        updateCreatorProfile,
        updatePublisherProfile,
        updateCreatorSettings,
        loginUser,
        loginWithGoogle,
        sendPasswordReset,
        registerCreator,
        verifySignupOtp,
        resendSignupOtp,
        logoutUser,
        createCampaign,
        updateCampaignStatus,
        applyForCampaign,
        withdrawApplication,
        updateApplicationStatus,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        uploadFile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
