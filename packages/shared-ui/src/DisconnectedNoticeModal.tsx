'use client';

import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { SUPABASE_DISCONNECTED_MESSAGE, SUPABASE_DISCONNECTED_TITLE } from '@promo/supabase';

interface DisconnectedNoticeModalProps {
  open: boolean;
  actionLabel?: string;
  onClose: () => void;
  variant?: 'clay' | 'glass' | 'neu';
}

export function DisconnectedNoticeModal({
  open,
  actionLabel,
  onClose,
  variant = 'clay',
}: DisconnectedNoticeModalProps) {
  if (!open) return null;

  const cardClass =
    variant === 'glass'
      ? 'bg-slate-900/90 text-slate-100 border border-white/20 backdrop-blur-2xl shadow-2xl'
      : variant === 'neu'
      ? 'bg-[#E9EEF4] text-slate-800 border border-white/70 shadow-[12px_12px_28px_#c5cdd7,-12px_-12px_28px_#ffffff]'
      : 'bg-[#FFFDFB] text-slate-800 border border-[#F2E4D9] shadow-[16px_16px_36px_rgba(160,120,100,0.22),-8px_-8px_20px_rgba(255,255,255,0.9)]';

  const buttonClass =
    variant === 'glass'
      ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
      : variant === 'neu'
      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-[4px_4px_10px_#c5cdd7,-4px_-4px_10px_#ffffff]'
      : 'bg-[#FF6B4A] hover:bg-[#f05a38] text-white shadow-[0_6px_16px_rgba(255,107,74,0.3)]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="supabase-notice-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
    >
      <div className={`w-full max-w-md rounded-3xl p-6 ${cardClass}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 id="supabase-notice-title" className="text-base font-bold">
                {SUPABASE_DISCONNECTED_TITLE}
              </h3>
              {actionLabel ? (
                <p className="mt-0.5 text-xs opacity-75">Attempted action: {actionLabel}</p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close configuration notice"
            className="rounded-xl p-1.5 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed opacity-90">{SUPABASE_DISCONNECTED_MESSAGE}</p>

        <div className="mt-4 rounded-2xl bg-black/5 p-3 text-[11px] leading-relaxed">
          No fake authentication session or database write was performed. All existing UI states remain strictly read-only preview fixtures until Supabase credentials are connected.
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className={`rounded-2xl px-5 py-2.5 text-xs font-bold transition-colors ${buttonClass}`}
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  );
}
