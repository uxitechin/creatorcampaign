'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { contactFormSchema } from '@promo/validations';
import { isSupabaseConfigured } from '@promo/supabase';
import { DisconnectedNoticeModal } from '@promo/shared-ui';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { toast } from 'sonner';

type ContactValues = z.infer<typeof contactFormSchema>;

export default function ContactPage() {
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const supabaseConnected = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { fullName: '', email: '', subject: '', message: '' },
  });

  const onSubmit = async (values: ContactValues) => {
    setServerError(null);
    if (!supabaseConnected) {
      setNoticeOpen(true);
      toast.info('Inquiry validated. Connect Supabase to dispatch messages.');
      return;
    }

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (res.status === 503 && data.disconnected) {
        setNoticeOpen(true);
        return;
      }
      if (!res.ok || !data.ok) {
        setServerError(data.error || 'Could not send message.');
        toast.error(data.error || 'Could not send message.');
        return;
      }
      setSent(true);
      reset();
      toast.success('Inquiry sent to the CREATORS CAMPAIGN team.');
    } catch {
      setServerError('Network error while sending message.');
      toast.error('Network error while sending message.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="clay-card p-8 sm:p-10">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFEAE4] text-[#D94A27]">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#221C19]">Contact Us</h1>
            <p className="text-xs text-[#6E6159]">Questions about a campaign or marketplace guidelines?</p>
          </div>
        </div>

        {sent ? (
          <div className="mt-6 rounded-2xl bg-[#E5F9F1] p-5 text-xs font-bold text-[#0A7D53] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Thank you! Your inquiry has been recorded securely for our team.</span>
          </div>
        ) : null}

        {serverError ? (
          <div role="alert" className="mt-5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
            {serverError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#4E433C] mb-1">Your Name *</label>
              <input
                type="text"
                {...register('fullName')}
                placeholder="Full name"
                className="clay-inset w-full px-4 py-3 text-xs font-semibold text-[#221C19] focus:outline-none"
              />
              {errors.fullName ? <p className="mt-1 text-[11px] font-bold text-rose-600">{errors.fullName.message}</p> : null}
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4E433C] mb-1">Email *</label>
              <input
                type="email"
                {...register('email')}
                placeholder="you@example.com"
                className="clay-inset w-full px-4 py-3 text-xs font-semibold text-[#221C19] focus:outline-none"
              />
              {errors.email ? <p className="mt-1 text-[11px] font-bold text-rose-600">{errors.email.message}</p> : null}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4E433C] mb-1">Subject *</label>
            <input
              type="text"
              {...register('subject')}
              placeholder="Campaign inquiry or partnership question"
              className="clay-inset w-full px-4 py-3 text-xs font-semibold text-[#221C19] focus:outline-none"
            />
            {errors.subject ? <p className="mt-1 text-[11px] font-bold text-rose-600">{errors.subject.message}</p> : null}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4E433C] mb-1">Message *</label>
            <textarea
              rows={4}
              {...register('message')}
              placeholder="Write your message here..."
              className="clay-inset w-full px-4 py-3 text-xs font-semibold text-[#221C19] focus:outline-none"
            />
            {errors.message ? <p className="mt-1 text-[11px] font-bold text-rose-600">{errors.message.message}</p> : null}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="clay-btn-primary inline-flex items-center gap-2 px-6 py-3 text-xs font-bold disabled:opacity-60"
            >
              <Send className="h-4 w-4" /> {isSubmitting ? 'Sending...' : 'Send Message'}
            </button>
          </div>
        </form>
      </div>

      <DisconnectedNoticeModal
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        actionLabel="Send Contact Inquiry"
        variant="clay"
      />
    </div>
  );
}
