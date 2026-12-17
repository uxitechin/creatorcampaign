'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserSupabaseClient } from '@promo/supabase';

export function PublicRealtimeBridge({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const scheduleRefresh = () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
      refreshTimerRef.current = setTimeout(() => {
        refreshTimerRef.current = null;
        router.refresh();
      }, 1000);
    };

    const channel = supabase
      .channel('public-marketplace-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campaigns' },
        (payload) => {
          const nextStatus = (payload.new as { status?: string } | null)?.status;
          const prevStatus = (payload.old as { status?: string } | null)?.status;
          if (nextStatus === 'PUBLISHED' || prevStatus === 'PUBLISHED') {
            scheduleRefresh();
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campaign_categories' },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
      supabase.removeChannel(channel);
    };
  }, [enabled, router]);

  return null;
}
