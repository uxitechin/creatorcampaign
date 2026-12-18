'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

interface OwnerOtpVerifyPanelProps {
  email: string;
  maskedEmail: string;
  initialOtpLength?: number;
  initialCooldownSeconds?: number;
  verifyEndpoint?: string;
  resendEndpoint?: string;
  idleHeading?: string;
  successHeading?: string;
  successSubtext?: string;
  onChangeEmail: () => void;
  onVerified: () => void;
}

type VerifyVisualState = 'idle' | 'verifying' | 'success' | 'error' | 'expired';

const CONVERGE_TRANSFORMS = [
  'translate-x-[155%] scale-50 opacity-0 rounded-full',
  'translate-x-[52%] scale-50 opacity-0 rounded-full',
  '-translate-x-[52%] scale-50 opacity-0 rounded-full',
  '-translate-x-[155%] scale-50 opacity-0 rounded-full',
];

export function OwnerOtpVerifyPanel({
  email,
  maskedEmail,
  initialOtpLength = 4,
  initialCooldownSeconds = 30,
  verifyEndpoint = '/api/auth/verify-otp',
  resendEndpoint = '/api/auth/resend-otp',
  idleHeading = 'Verify Your Business Email',
  successHeading = 'Email Verified Successfully',
  successSubtext = 'Preparing your secure password setup step...',
  onChangeEmail,
  onVerified,
}: OwnerOtpVerifyPanelProps) {
  const otpLength = initialOtpLength === 4 ? 4 : 4;
  const [digits, setDigits] = useState<string[]>(() => Array(otpLength).fill(''));
  const [visualState, setVisualState] = useState<VerifyVisualState>('idle');
  const [errorMorphVisible, setErrorMorphVisible] = useState(false);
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
  const errorMorphTimerRef = useRef<number | null>(null);

  useEffect(() => {
    inputRefs.current[0]?.focus();
    return () => {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
      }
      if (errorMorphTimerRef.current) {
        window.clearTimeout(errorMorphTimerRef.current);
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
  const isComplete = codeValue.length === otpLength && /^\d{4}$/.test(codeValue);
  const isVerifying = visualState === 'verifying';
  const isSuccess = visualState === 'success';
  const isErrorState = visualState === 'error' || visualState === 'expired';
  const isMorphed = isSuccess || (isErrorState && errorMorphVisible);

  const submitVerify = async (explicitCode?: string) => {
    const codeToCheck = explicitCode ?? codeValue;
    if (
      verifyLockRef.current ||
      isVerifying ||
      isSuccess ||
      codeToCheck.length !== otpLength ||
      !/^\d{4}$/.test(codeToCheck)
    ) {
      return;
    }

    if (errorMorphTimerRef.current) {
      window.clearTimeout(errorMorphTimerRef.current);
      errorMorphTimerRef.current = null;
    }

    verifyLockRef.current = true;
    setErrorMorphVisible(false);
    setVisualState('verifying');
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const response = await fetch(verifyEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: codeToCheck }),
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
        setErrorMorphVisible(true);
        setShakeTick((c) => c + 1);
        setRemainingAttempts(
          typeof payload.remainingAttempts === 'number' ? payload.remainingAttempts : null
        );
        const msg = isExpired
          ? 'Your verification code has expired. Request a new code.'
          : payload.error || 'Incorrect verification code';
        setErrorMessage(msg);
        toast.error(msg);

        errorMorphTimerRef.current = window.setTimeout(() => {
          setErrorMorphVisible(false);
          inputRefs.current[otpLength - 1]?.focus();
        }, 1250);
        return;
      }

      setVisualState('success');
      setRemainingAttempts(null);
      setInfoMessage(successHeading);
      toast.success(successHeading);
      transitionTimerRef.current = window.setTimeout(() => {
        onVerified();
      }, 1150);
    } catch {
      setVisualState('error');
      setErrorMorphVisible(true);
      setShakeTick((c) => c + 1);
      setErrorMessage('Network error while verifying your email. Please try again.');
      errorMorphTimerRef.current = window.setTimeout(() => {
        setErrorMorphVisible(false);
      }, 1250);
    } finally {
      verifyLockRef.current = false;
    }
  };

  const handleDigitChange = (index: number, rawValue: string) => {
    if (isVerifying || isSuccess) return;
    const cleaned = rawValue.replace(/\D/g, '');
    setErrorMessage(null);
    setErrorMorphVisible(false);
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
      const joined = nextDigits.join('');
      if (joined.length === otpLength) {
        void submitVerify(joined);
      }
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = cleaned;
    setDigits(nextDigits);

    if (index < otpLength - 1) {
      inputRefs.current[index + 1]?.focus();
    } else {
      const joined = nextDigits.join('');
      if (joined.length === otpLength) {
        void submitVerify(joined);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isVerifying || isSuccess) return;
    if (e.key === 'Backspace') {
      setErrorMessage(null);
      setErrorMorphVisible(false);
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
    setErrorMorphVisible(false);
    if (visualState !== 'idle') setVisualState('idle');
    const next = Array(otpLength).fill('');
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setDigits(next);
    const targetIdx = Math.min(pasted.length - 1, otpLength - 1);
    inputRefs.current[Math.max(0, targetIdx)]?.focus();
    if (pasted.length === otpLength) {
      void submitVerify(pasted);
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void submitVerify();
  };

  const handleResend = async () => {
    if (resendLockRef.current || resending || cooldown > 0 || isVerifying || isSuccess) return;

    if (errorMorphTimerRef.current) {
      window.clearTimeout(errorMorphTimerRef.current);
      errorMorphTimerRef.current = null;
    }

    resendLockRef.current = true;
    setResending(true);
    setErrorMessage(null);
    setInfoMessage(null);
    setErrorMorphVisible(false);
    setRemainingAttempts(null);

    try {
      const response = await fetch(resendEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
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

      setDigits(Array(otpLength).fill(''));
      setVisualState('idle');
      setCooldown(payload.cooldownSeconds ?? 30);
      setInfoMessage(payload.message || 'A new 4-digit verification code has been sent.');
      toast.success('New 4-digit verification code sent!');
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
      <div className="rounded-2xl border border-[#F3D8C6] bg-gradient-to-b from-[#FFF4EB] to-[#FFFAF6] px-5 py-4 text-center shadow-[0_10px_24px_rgba(241,90,36,0.08)]">
        <h2 className="text-lg font-extrabold text-[#1F1A17]">
          {isSuccess ? successHeading : idleHeading}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#665951]">
          {isSuccess ? (
            successSubtext
          ) : (
            <>
              We&apos;ve sent a 4-digit verification code to{' '}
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

      <form onSubmit={handleFormSubmit} className="space-y-5">
        <div>
          <label className="block text-center text-xs font-bold text-[#433A34] mb-3">
            Enter the 4-digit verification code
          </label>

          {/* 4-Digit Input Row that morphs into Green Circle Tick (true) or Red Circle X (false) */}
          <div className="relative flex min-h-[76px] items-center justify-center">
            <div
              key={shakeTick}
              className={`flex items-center justify-center gap-3 ${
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
                  className={`clay-input h-14 w-13 sm:h-15 sm:w-14 text-center text-2xl font-extrabold text-[#25211E] transition-all duration-300 ease-out focus:outline-none ${
                    digit && !isMorphed ? 'otp-digit-pop' : ''
                  } ${
                    isMorphed
                      ? `${CONVERGE_TRANSFORMS[idx]} pointer-events-none ${
                          isSuccess
                            ? '!border-emerald-500 !bg-emerald-500/20'
                            : '!border-rose-500 !bg-rose-500/20'
                        }`
                      : isErrorState
                      ? '!border-rose-500 !bg-rose-50/70'
                      : 'focus:!border-[#F15A24] focus:ring-2 focus:ring-[#F15A24]/25'
                  }`}
                />
              ))}
            </div>

            {isSuccess ? (
              <div
                aria-label="Verification succeeded"
                className="otp-circle-reveal absolute inset-0 mx-auto my-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 shadow-[0_12px_28px_rgba(5,150,105,0.36)] ring-4 ring-emerald-200"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-8 w-8 fill-none stroke-white stroke-[2.8]"
                  aria-hidden="true"
                >
                  <path
                    d="M5 13l4 4L19 7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="otp-check-path"
                  />
                </svg>
              </div>
            ) : isErrorState && errorMorphVisible ? (
              <div
                aria-label="Incorrect verification code"
                className="otp-circle-reveal absolute inset-0 mx-auto my-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-600 shadow-[0_12px_28px_rgba(225,29,72,0.34)] ring-4 ring-rose-200"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-8 w-8 fill-none stroke-white stroke-[2.8]"
                  aria-hidden="true"
                >
                  <path
                    d="M6 6l12 12"
                    strokeLinecap="round"
                    className="otp-x-path-1"
                  />
                  <path
                    d="M18 6L6 18"
                    strokeLinecap="round"
                    className="otp-x-path-2"
                  />
                </svg>
              </div>
            ) : null}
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
              <CheckCircle2 className="h-4 w-4" /> {successHeading}
            </>
          ) : (
            'Verify 4-Digit Code'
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
