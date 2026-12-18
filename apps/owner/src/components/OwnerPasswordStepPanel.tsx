'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ownerStep3PasswordSchema, type ownerStep1Schema } from '@promo/validations';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { toast } from 'sonner';

type Step1Values = z.infer<typeof ownerStep1Schema>;
type Step3Values = z.infer<typeof ownerStep3PasswordSchema>;

interface OwnerPasswordStepPanelProps {
  mode?: 'register' | 'reset';
  maskedEmail: string;
  step1Data?: Step1Values;
  onComplete: (completedEmail?: string) => void;
  onRestartRequested: () => void;
}

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  barClass: string;
  textClass: string;
} {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Za-z]/.test(password) && /[0-9]/.test(password)) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  if (score <= 1) {
    return { score: 1, label: 'Weak', barClass: 'bg-rose-500 w-1/4', textClass: 'text-rose-700' };
  }
  if (score === 2) {
    return { score: 2, label: 'Fair', barClass: 'bg-amber-500 w-2/4', textClass: 'text-amber-700' };
  }
  if (score === 3) {
    return { score: 3, label: 'Good', barClass: 'bg-[#F15A24] w-3/4', textClass: 'text-[#D9471E]' };
  }
  return { score: 4, label: 'Strong', barClass: 'bg-emerald-600 w-full', textClass: 'text-emerald-700' };
}

export function OwnerPasswordStepPanel({
  mode = 'register',
  maskedEmail,
  step1Data,
  onComplete,
  onRestartRequested,
}: OwnerPasswordStepPanelProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  const form = useForm<Step3Values>({
    resolver: zodResolver(ownerStep3PasswordSchema),
    mode: 'onChange',
    defaultValues: { password: '', confirmPassword: '' },
  });

  const [watchedPassword, watchedConfirm] = useWatch({
    control: form.control,
    name: ['password', 'confirmPassword'],
  });
  const passwordValue = watchedPassword || '';
  const confirmValue = watchedConfirm || '';
  const strength = useMemo(() => getPasswordStrength(passwordValue), [passwordValue]);
  const hasMinLen = passwordValue.length >= 8;
  const hasLetter = /[A-Za-z]/.test(passwordValue);
  const hasNumber = /[0-9]/.test(passwordValue);

  const handleCompleteSubmit = async (values: Step3Values) => {
    if (submitLockRef.current || submitting) return;

    submitLockRef.current = true;
    setSubmitting(true);
    setServerError(null);

    try {
      const endpoint =
        mode === 'reset'
          ? '/api/auth/forgot-password/reset'
          : '/api/auth/complete-registration';
      const requestBody =
        mode === 'reset'
          ? {
              password: values.password,
              confirmPassword: values.confirmPassword,
            }
          : {
              ...step1Data,
              password: values.password,
              confirmPassword: values.confirmPassword,
            };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        email?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        const msg =
          payload.error ||
          (mode === 'reset'
            ? 'Could not update password. Please try again.'
            : 'Could not create Owner account. Please try again.');
        setServerError(msg);
        toast.error(msg);
        if (payload.code === 'OTP_SESSION_REQUIRED' || payload.code === 'RESET_SESSION_REQUIRED') {
          onRestartRequested();
        }
        return;
      }

      toast.success(
        mode === 'reset'
          ? 'Password updated! Sign in with your new password.'
          : 'Your Business Account Has Been Created!'
      );
      onComplete(payload.email);
    } catch {
      setServerError(
        mode === 'reset'
          ? 'Network error while updating your password. Please try again.'
          : 'Network error while creating your account. Please try again.'
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    void form.handleSubmit(handleCompleteSubmit)(e);
  };

  return (
    <div className="otp-step-enter mt-6 space-y-5">
      <div className="rounded-2xl bg-[#EBFBF4] border border-emerald-200 p-4 text-center">
        <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-[0_6px_16px_rgba(5,150,105,0.25)]">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-extrabold text-[#1F1A17]">
          {mode === 'reset' ? 'Set Your New Password' : 'Secure Your Business Account'}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#433A34]">
          {mode === 'reset' ? (
            <>
              Reset code verified for <span className="font-bold">{maskedEmail}</span>. Enter a new password to sign in.
            </>
          ) : (
            <>
              Your email (<span className="font-bold">{maskedEmail}</span>) is verified. Now create a password to access your Owner Dashboard.
            </>
          )}
        </p>
      </div>

      {serverError ? (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700"
        >
          {serverError}
        </div>
      ) : null}

      <form onSubmit={handleFormSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="create-password" className="block text-xs font-bold text-[#433A34] mb-1.5">
            Create Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#847267]" />
            <input
              id="create-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              {...form.register('password')}
              placeholder="Minimum 8 characters"
              className="clay-input w-full pl-10 pr-10 py-2.5 text-sm sm:text-xs font-semibold"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-2.5 rounded-lg p-1 text-[#665951] hover:text-[#1F1A17]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.formState.errors.password ? (
            <p className="mt-1 text-[11px] font-bold text-rose-700">
              {form.formState.errors.password.message}
            </p>
          ) : null}

          {passwordValue.length > 0 ? (
            <div className="mt-2.5 space-y-1.5 rounded-xl bg-[#FAF2EA] p-3 border border-[#EAD9CA]">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-[#665951]">Password Strength</span>
                <span className={strength.textClass}>{strength.label}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8D8CA]">
                <div className={`h-full rounded-full transition-all duration-200 ${strength.barClass}`} />
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5 text-[11px] font-semibold">
                <span className={hasMinLen ? 'text-emerald-700' : 'text-[#847267]'}>
                  {hasMinLen ? '✓' : '○'} 8+ chars
                </span>
                <span className={hasLetter ? 'text-emerald-700' : 'text-[#847267]'}>
                  {hasLetter ? '✓' : '○'} 1 letter
                </span>
                <span className={hasNumber ? 'text-emerald-700' : 'text-[#847267]'}>
                  {hasNumber ? '✓' : '○'} 1 number
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <div>
          <label htmlFor="confirm-password" className="block text-xs font-bold text-[#433A34] mb-1.5">
            Confirm Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#847267]" />
            <input
              id="confirm-password"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              {...form.register('confirmPassword')}
              placeholder="Re-enter your password"
              className="clay-input w-full pl-10 pr-10 py-2.5 text-sm sm:text-xs font-semibold"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              className="absolute right-3 top-2.5 rounded-lg p-1 text-[#665951] hover:text-[#1F1A17]"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.formState.errors.confirmPassword ? (
            <p className="mt-1 text-[11px] font-bold text-rose-700">
              {form.formState.errors.confirmPassword.message}
            </p>
          ) : confirmValue.length > 0 && confirmValue === passwordValue ? (
            <p className="mt-1 text-[11px] font-bold text-emerald-700">✓ Passwords match</p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={!form.formState.isValid || submitting}
          className="clay-btn-primary flex w-full items-center justify-center gap-2 py-3 text-xs font-bold disabled:opacity-55"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />{' '}
              {mode === 'reset' ? 'Updating Password...' : 'Creating Owner Account...'}
            </>
          ) : (
            <>
              {mode === 'reset' ? 'Update Password & Return to Login' : 'Create Owner Account'}{' '}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
