'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Loader2, RefreshCw, Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

interface OwnerOtpVerifyPanelProps {
  email: string;
  maskedEmail: string;
  initialOtpLength?: number;
  initialCooldownSeconds?: number;
  onChangeEmail: () => void;
  onVerified: () => void;
}

type VerifyVisualState = 'idle' | 'verifying' | 'success' | 'error' | 'expired';

export function OwnerOtpVerifyPanel({
  email,
  maskedEmail,
  initialOtpLength = 6,
  initialCooldownSeconds = 30,
  onChangeEmail,
  onVerified,
}: OwnerOtpVerifyPanelProps) {
  const [otpLength, setOtpLength] = useState(initialOtpLength);
  const [digits, setDigits] = useState<string[]>(() => Array(initialOtpLength).fill(''));
  const [visualState, setVisualState] = useState<VerifyVisualState>('idle');
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(initialCooldownSeconds);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const verifyLockRef = useRef(false);
  const resendLockRef = useRef(false);
  const transitionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    inputRefs.current[0]?.focus();
    return () => {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, [otpLength]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const codeValue = digits.join('');
  const isComplete = codeValue.length === otpLength && /^\d+$/.test(codeValue);
  const isVerifying = visualState === 'verifying';
  const isSuccess = visualState === 'success';
  const isErrorState = visualState === 'error' || visualState === 'expired';

  const handleDigitChange = (index: number, rawValue: string) => {
    if (isVerifying || isSuccess) return;
    const cleaned = rawValue.replace(/\D/g, '');
    setErrorMessage(null);
    if (visualState !== 'idle') setVisualState('idle');

    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const nextDigits = Array(otpLength).fill('');
      for (let i = 0; i < Math.min(cleaned.length, otpLength); i += 1) {
        nextDigits[i] = cleaned[i];
      }
      setDigits(nextDigits);
      const focusIdx = Math.min(cleaned.length, otpLength - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });

    if (index < otpLength - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isVerifying || isSuccess) return;
    if (e.key === 'Backspace') {
      setErrorMessage(null);
      if (visualState !== 'idle') setVisualState('idle');
      if (digits[index]) {
        setDigits((prev) => {
          const next = [...prev];
          next[index] = '';
          return next;
        });
      } else if (index > 0) {
        setDigits((prev) => {
          const next = [...prev];
          next[index - 1] = '';
          return next;
        });
        inputRefs.current[index - 1]?.focus();
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && index < otpLength - 1) {
      inputRefs.current[index + 1]?.focus();
      e.preventDefault();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (isVerifying || isSuccess) return;
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, otpLength);
    if (!pasted) return;
    setErrorMessage(null);
    if (visualState !== 'idle') setVisualState('idle');
    const next = Array(otpLength).fill('');
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setDigits(next);
    const targetIdx = Math.min(pasted.length - 1, otpLength - 1);
    inputRefs.current[Math.max(0, targetIdx)]?.focus();
  };

  const submitVerify = async () => {
    if (verifyLockRef.current || isVerifying || isSuccess || !isComplete) return;

    verifyLockRef.current = true;
    setVisualState('verifying');
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: codeValue }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        error?: string;
        remainingAttempts?: number;
        message?: string;
      };

      if (!response.ok || !payload.ok) {
        const isExpired = payload.code === 'EXPIRED_OTP';
        setVisualState(isExpired ? 'expired' : 'error');
        setShakeTick((c) => c + 1);
        setRemainingAttempts(
          typeof payload.remainingAttempts === 'number' ? payload.remainingAttempts : null
        );
        const msg = isExpired
          ? 'Your verification code has expired. Request a new code.'
          : payload.error || 'Incorrect verification code';
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      setVisualState('success');
      setRemainingAttempts(null);
      setInfoMessage('Email Verified Successfully');
      toast.success('Email Verified Successfully');
      transitionTimerRef.current = window.setTimeout(() => {
        onVerified();
      }, 900);
    } catch {
      setVisualState('error');
      setShakeTick((c) => c + 1);
      setErrorMessage('Network error while verifying your email. Please try again.');
    } finally {
      verifyLockRef.current = false;
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void submitVerify();
  };

  const handleResend = async () => {
    if (resendLockRef.current || resending || cooldown > 0 || isVerifying || isSuccess) return;

    resendLockRef.current = true;
    setResending(true);
    setErrorMessage(null);
    setInfoMessage(null);
    setRemainingAttempts(null);

    try {
      const response = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        otpLength?: number;
        cooldownSeconds?: number;
        retryAfterSeconds?: number;
        error?: string;
        message?: string;
      };

      if (!response.ok || !payload.ok) {
        if (payload.retryAfterSeconds) {
          setCooldown(payload.retryAfterSeconds);
        }
        const msg = payload.error || 'Could not resend verification code.';
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      const nextLen = payload.otpLength && payload.otpLength >= 6 ? payload.otpLength : otpLength;
      setOtpLength(nextLen);
      setDigits(Array(nextLen).fill(''));
      setVisualState('idle');
      setCooldown(payload.cooldownSeconds ?? 30);
      setInfoMessage(payload.message || 'A fresh verification code has been sent.');
      toast.success('New verification code sent!');
      inputRefs.current[0]?.focus();
    } catch {
      setErrorMessage('Network error while resending verification code.');
    } finally {
      resendLockRef.current = false;
      setResending(false);
    }
  };

  return (
    <div className="otp-step-enter mt-6 space-y-5">
      {/* Animated Shield Banner */}
      <div
        className={`relative overflow-hidden rounded-2xl border p-5 text-center transition-all duration-300 ${
          isSuccess
            ? 'bg-emerald-50/90 border-emerald-200 shadow-[0_12px_28px_rgba(16,185,129,0.16)]'
            : isErrorState
            ? 'bg-rose-50/90 border-rose-200 shadow-[0_12px_28px_rgba(225,29,72,0.12)]'
            : 'bg-gradient-to-b from-[#FFF4EB] to-[#FFFAF6] border-[#F3D8C6] shadow-[0_12px_28px_rgba(241,90,36,0.10)]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-10 left-1/2 h-24 w-44 -translate-x-1/2 rounded-full blur-2xl transition-colors duration-300 ${
            isSuccess
              ? 'bg-emerald-400/25'
              : isErrorState
              ? 'bg-rose-400/20'
              : 'bg-[#F15A24]/20'
          }`}
        />

        <div
          className={`relative mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl text-white transition-all duration-300 ${
            isSuccess
              ? 'bg-emerald-600 shadow-[0_8px_20px_rgba(5,150,105,0.32)] scale-105'
              : isErrorState
              ? 'bg-rose-600 shadow-[0_8px_20px_rgba(225,29,72,0.28)]'
              : 'bg-gradient-to-br from-[#FF7A45] to-[#F15A24] shadow-[0_8px_20px_rgba(241,90,36,0.32)]'
          }`}
        >
          {isVerifying ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : isSuccess ? (
            <svg viewBox="0 0 24 24" className="h-7 w-7 fill-none stroke-white stroke-[2.5]" aria-hidden="true">
              <path
                d="M5 13l4 4L19 7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="otp-check-path"
              />
            </svg>
          ) : isErrorState ? (
            <ShieldAlert className="h-6 w-6" />
          ) : (
            <Shield className="h-6 w-6" />
          )}
        </div>

        <h2 className="text-lg font-extrabold text-[#1F1A17]">
          {isSuccess ? 'Email Verified Successfully' : 'Verify Your Business Email'}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#665951]">
          {isSuccess ? (
            'Preparing your secure password setup step...'
          ) : (
            <>
              We&apos;ve sent a {otpLength === 6 ? 'six-digit' : `${otpLength}-digit`} verification code to{' '}
              <span className="inline-block rounded-full bg-white/90 px-2.5 py-0.5 font-extrabold text-[#25211E] ring-1 ring-[#E6D4C6]">
                {maskedEmail}
              </span>
              .
            </>
          )}
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-center text-xs font-bold text-rose-700"
        >
          <div>{errorMessage}</div>
          {remainingAttempts !== null && remainingAttempts > 0 ? (
            <div className="mt-1 text-[11px] font-semibold text-rose-600">
              {remainingAttempts} verification attempt{remainingAttempts === 1 ? '' : 's'} remaining
            </div>
          ) : null}
        </div>
      ) : null}

      {infoMessage && !isSuccess ? (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-center text-xs font-bold text-emerald-800"
        >
          {infoMessage}
        </div>
      ) : null}

      <form onSubmit={handleFormSubmit} className="space-y-4">
        <div>
          <label className="block text-center text-xs font-bold text-[#433A34] mb-3">
            Enter the {otpLength === 6 ? '6-digit' : `${otpLength}-digit`} verification code
          </label>
          <div
            key={shakeTick}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 ${
              isErrorState && shakeTick > 0 ? 'otp-error-shake' : ''
            }`}
          >
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                maxLength={otpLength}
                disabled={isVerifying || isSuccess}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={handlePaste}
                aria-label={`Verification digit ${idx + 1}`}
                className={`clay-input h-12 w-10 sm:w-11 text-center text-lg font-extrabold text-[#25211E] transition-all duration-150 focus:outline-none ${
                  digit ? 'otp-digit-pop' : ''
                } ${
                  isSuccess
                    ? '!border-emerald-500 !bg-emerald-50/70'
                    : isErrorState
                    ? '!border-rose-500 !bg-rose-50/60'
                    : 'focus:!border-[#F15A24] focus:ring-2 focus:ring-[#F15A24]/25'
                }`}
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={!isComplete || isVerifying || isSuccess}
          className="clay-btn-primary flex w-full items-center justify-center gap-2 py-3 text-xs font-bold disabled:opacity-55"
        >
          {isVerifying ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Verifying your email...
            </>
          ) : isSuccess ? (
            <>
              <ShieldCheck className="h-4 w-4" /> Email Verified Successfully
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" /> Verify Email
            </>
          )}
        </button>
      </form>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 border-t border-[#E7D9CD] pt-4 text-xs">
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[#665951]">
          <span>Didn&apos;t receive the code?</span>
          <button
            type="button"
            onClick={() => void handleResend()}
            disabled={cooldown > 0 || resending || isVerifying || isSuccess}
            className="inline-flex items-center gap-1 font-bold text-[#D94524] hover:underline disabled:text-[#847267] disabled:no-underline"
          >
            <RefreshCw className={`h-3 w-3 ${resending ? 'animate-spin' : ''}`} />
            {resending
              ? 'Sending OTP...'
              : cooldown > 0
              ? `Resend OTP in ${cooldown} second${cooldown === 1 ? '' : 's'}`
              : 'Resend OTP'}
          </button>
        </div>

        <button
          type="button"
          onClick={onChangeEmail}
          disabled={isVerifying || resending || isSuccess}
          className="inline-flex items-center gap-1 font-bold text-[#665951] hover:text-[#1F1A17] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Change Email
        </button>
      </div>
    </div>
  );
}
