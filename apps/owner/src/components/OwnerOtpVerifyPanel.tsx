'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Loader2, MailCheck, RefreshCw, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

interface OwnerOtpVerifyPanelProps {
  email: string;
  maskedEmail: string;
  initialOtpLength?: number;
  initialCooldownSeconds?: number;
  onChangeEmail: () => void;
  onVerified: () => void;
}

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
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(initialCooldownSeconds);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const verifyLockRef = useRef(false);
  const resendLockRef = useRef(false);

  useEffect(() => {
    inputRefs.current[0]?.focus();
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

  const handleDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, '');
    setError(null);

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
    if (e.key === 'Backspace') {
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
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, otpLength);
    if (!pasted) return;
    setError(null);
    const next = Array(otpLength).fill('');
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setDigits(next);
    const targetIdx = Math.min(pasted.length - 1, otpLength - 1);
    inputRefs.current[Math.max(0, targetIdx)]?.focus();
  };

  const submitVerify = async () => {
    if (verifyLockRef.current || verifying || !isComplete) return;

    verifyLockRef.current = true;
    setVerifying(true);
    setError(null);
    setInfoMessage(null);

    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: codeValue }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
      };

      if (!response.ok || !payload.ok) {
        const msg =
          payload.error ||
          'Invalid or expired verification code. Please check your code or request a new OTP.';
        setError(msg);
        toast.error(msg);
        return;
      }

      toast.success('Email verified! Business Owner account created.');
      onVerified();
    } catch {
      setError('Network error while verifying your OTP. Please try again.');
    } finally {
      verifyLockRef.current = false;
      setVerifying(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void submitVerify();
  };

  const handleResend = async () => {
    if (resendLockRef.current || resending || cooldown > 0) return;

    resendLockRef.current = true;
    setResending(true);
    setError(null);
    setInfoMessage(null);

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
        setError(msg);
        toast.error(msg);
        return;
      }

      const nextLen = payload.otpLength && payload.otpLength >= 6 ? payload.otpLength : otpLength;
      setOtpLength(nextLen);
      setDigits(Array(nextLen).fill(''));
      setCooldown(payload.cooldownSeconds ?? 30);
      setInfoMessage(payload.message || 'A fresh verification code has been sent.');
      toast.success('New OTP sent to your email.');
      inputRefs.current[0]?.focus();
    } catch {
      setError('Network error while resending verification code.');
    } finally {
      resendLockRef.current = false;
      setResending(false);
    }
  };

  return (
    <div className="mt-6 space-y-5">
      <div className="rounded-2xl bg-[#FFF4EC] border border-[#F2D5C2] p-4 text-center">
        <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F15A24] text-white shadow-[0_6px_16px_rgba(241,90,36,0.28)]">
          <MailCheck className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-extrabold text-[#1F1A17]">Verify Your Email</h2>
        <p className="mt-1 text-xs leading-relaxed text-[#665951]">
          We&apos;ve sent a {otpLength === 6 ? '6-digit' : `${otpLength}-digit`} verification code to{' '}
          <span className="font-bold text-[#25211E]">{maskedEmail}</span>.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700"
        >
          {error}
        </div>
      ) : null}

      {infoMessage ? (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-800"
        >
          {infoMessage}
        </div>
      ) : null}

      <form onSubmit={handleFormSubmit} className="space-y-4">
        <div>
          <label className="block text-center text-xs font-bold text-[#433A34] mb-3">
            Enter the {otpLength === 6 ? '6-digit' : `${otpLength}-digit`} code
          </label>
          <div className="flex items-center justify-center gap-1.5 sm:gap-2">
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
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={handlePaste}
                aria-label={`Verification digit ${idx + 1}`}
                className="clay-input h-12 w-10 sm:w-11 text-center text-lg font-extrabold text-[#1F1A17] focus:border-[#F15A24] focus:outline-none"
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={!isComplete || verifying}
          className="clay-btn-primary flex w-full items-center justify-center gap-2 py-3 text-xs font-bold disabled:opacity-55"
        >
          {verifying ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Verifying Email...
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" /> Verify Email
            </>
          )}
        </button>
      </form>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 border-t border-[#E7D9CD] pt-4 text-xs">
        <button
          type="button"
          onClick={() => void handleResend()}
          disabled={cooldown > 0 || resending}
          className="inline-flex items-center gap-1.5 font-bold text-[#D94524] hover:underline disabled:text-[#847267] disabled:no-underline"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
          {resending
            ? 'Sending new OTP...'
            : cooldown > 0
            ? `Resend OTP in ${cooldown} second${cooldown === 1 ? '' : 's'}`
            : 'Resend OTP'}
        </button>

        <button
          type="button"
          onClick={onChangeEmail}
          disabled={verifying || resending}
          className="inline-flex items-center gap-1 font-bold text-[#665951] hover:text-[#1F1A17] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Change Email
        </button>
      </div>
    </div>
  );
}
