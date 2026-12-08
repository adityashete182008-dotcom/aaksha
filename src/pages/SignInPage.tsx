import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Aperture,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
} from 'lucide-react';
import { getInitials, type AuthUser } from '../utils/authSession';

interface SignInPageProps {
  currentUser: AuthUser | null;
  onSignIn: (user: AuthUser, rememberMe?: boolean) => void;
  onSignOut: () => void;
}

type AuthTab = 'otp' | 'password';
type OtpChannel = 'email' | 'phone';
type OtpStep = 'request' | 'verify';

interface SendOtpResponse {
  ok: boolean;
  challengeId?: string;
  channel?: OtpChannel;
  maskedTarget?: string;
  expiresInSeconds?: number;
  resendCooldownSeconds?: number;
  deliveryMode?: string;
  devPreviewCode?: string;
  retryAfterSeconds?: number;
  error?: string;
}

interface VerifyOtpResponse {
  ok: boolean;
  user?: AuthUser;
  remainingAttempts?: number;
  expired?: boolean;
  locked?: boolean;
  error?: string;
}

function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function SignInPage({ currentUser, onSignIn, onSignOut }: SignInPageProps) {
  const navigate = useNavigate();

  const [authTab, setAuthTab] = useState<AuthTab>('otp');

  // Shared identity fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // OTP state
  const [otpChannel, setOtpChannel] = useState<OtpChannel>('email');
  const [otpStep, setOtpStep] = useState<OtpStep>('request');
  const [challengeId, setChallengeId] = useState('');
  const [maskedTarget, setMaskedTarget] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [expiresIn, setExpiresIn] = useState(0);
  const [resendIn, setResendIn] = useState(0);
  const [deliveryMode, setDeliveryMode] = useState<string>('');
  const [devPreviewCode, setDevPreviewCode] = useState<string | null>(null);

  const digitRefs = useRef<Array<HTMLInputElement | null>>([]);
  const lastSubmittedCodeRef = useRef<string>('');

  // Password fallback state
  const [passwordMode, setPasswordMode] = useState<'signin' | 'signup'>('signin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Countdown timer for OTP expiry & resend cooldown
  useEffect(() => {
    if (otpStep !== 'verify') return;
    if (expiresIn <= 0 && resendIn <= 0) return;

    const timer = window.setInterval(() => {
      setExpiresIn((prev) => (prev > 0 ? prev - 1 : 0));
      setResendIn((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [otpStep, expiresIn, resendIn]);

  // Focus first OTP digit box on entering verify step
  useEffect(() => {
    if (otpStep === 'verify') {
      window.setTimeout(() => digitRefs.current[0]?.focus(), 60);
    }
  }, [otpStep]);

  const activeIdentifier = otpChannel === 'email' ? email.trim() : phone.trim();

  const requestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setStatusNote(null);

    if (otpChannel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (otpChannel === 'phone') {
      const digitsOnly = phone.replace(/\D/g, '');
      if (digitsOnly.length < 8 || digitsOnly.length > 15) {
        setError('Please enter a valid phone number with country code (e.g. +91 9876543210).');
        return;
      }
    }

    setIsSendingOtp(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: otpChannel,
          identifier: activeIdentifier,
          name: name.trim(),
        }),
      });
      const data = (await res.json()) as SendOtpResponse;

      if (!res.ok || !data.ok) {
        if (typeof data.retryAfterSeconds === 'number') {
          setResendIn(data.retryAfterSeconds);
        }
        setError(data.error || 'Unable to send verification code.');
        return;
      }

      setChallengeId(data.challengeId || '');
      setMaskedTarget(data.maskedTarget || activeIdentifier);
      setExpiresIn(data.expiresInSeconds ?? 300);
      setResendIn(data.resendCooldownSeconds ?? 30);
      setDeliveryMode(data.deliveryMode || 'dev-inbox');
      setDevPreviewCode(data.devPreviewCode || null);
      setOtpDigits(['', '', '', '', '', '']);
      lastSubmittedCodeRef.current = '';
      setOtpStep('verify');
      setStatusNote(
        data.deliveryMode === 'dev-inbox'
          ? 'Verification code generated on server (local inbox preview active).'
          : `Verification code sent to ${data.maskedTarget || activeIdentifier}.`
      );
    } catch {
      setError('Could not reach authentication server. Please ensure the server is running.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  const verifyOtpCode = useCallback(
    async (codeToVerify: string) => {
      if (codeToVerify.length !== 6 || isVerifyingOtp) return;
      setError(null);
      setIsVerifyingOtp(true);
      lastSubmittedCodeRef.current = codeToVerify;

      try {
        const res = await fetch('/api/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            channel: otpChannel,
            identifier: activeIdentifier,
            challengeId,
            code: codeToVerify,
            name: name.trim(),
          }),
        });
        const data = (await res.json()) as VerifyOtpResponse;

        if (!res.ok || !data.ok || !data.user) {
          setError(data.error || 'Verification failed. Please check the 6-digit code.');
          if (data.expired || data.locked) {
            setOtpDigits(['', '', '', '', '', '']);
          }
          return;
        }

        onSignIn(data.user, rememberMe);
        navigate('/dashboard');
      } catch {
        setError('Network error while verifying code. Please try again.');
      } finally {
        setIsVerifyingOtp(false);
      }
    },
    [
      activeIdentifier,
      challengeId,
      isVerifyingOtp,
      name,
      navigate,
      onSignIn,
      otpChannel,
      rememberMe,
    ]
  );

  // Auto-submit when all 6 digits are filled
  useEffect(() => {
    if (otpStep !== 'verify') return;
    const joined = otpDigits.join('');
    if (joined.length === 6 && joined !== lastSubmittedCodeRef.current && !isVerifyingOtp) {
      void verifyOtpCode(joined);
    }
  }, [otpDigits, otpStep, isVerifyingOtp, verifyOtpCode]);

  const handleDigitChange = (idx: number, rawVal: string) => {
    const cleaned = rawVal.replace(/\D/g, '');
    if (!cleaned) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[idx] = '';
        return next;
      });
      return;
    }

    // Support pasting or autofilling multiple digits into any box
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      setOtpDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < 6; i += 1) {
          next[i] = chars[i] ?? '';
        }
        return next;
      });
      const focusIdx = Math.min(5, chars.length - 1);
      digitRefs.current[focusIdx]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[idx] = cleaned;
      return next;
    });
    if (idx < 5) {
      digitRefs.current[idx + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      digitRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      digitRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      e.preventDefault();
      digitRefs.current[idx + 1]?.focus();
    }
  };

  const handleDigitPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    const focusIdx = Math.min(5, pasted.length - 1);
    digitRefs.current[focusIdx]?.focus();
  };

  const handleFillDevCode = () => {
    if (!devPreviewCode || devPreviewCode.length !== 6) return;
    lastSubmittedCodeRef.current = '';
    setOtpDigits(devPreviewCode.split(''));
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (passwordMode === 'signup' && trimmedName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const derivedName =
      passwordMode === 'signup'
        ? trimmedName
        : trimmedEmail
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());

    const user: AuthUser = {
      id: `photographer-${Date.now()}`,
      name: derivedName || 'AAKSHA Photographer',
      email: trimmedEmail,
      initials: getInitials(derivedName || trimmedEmail),
      signedInAt: new Date().toISOString(),
      verified: false,
      authProvider: 'password',
    };

    onSignIn(user, rememberMe);
    navigate('/dashboard');
  };

  const handleGuestContinue = () => {
    navigate('/studio');
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-7xl items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full items-stretch gap-8 lg:grid-cols-12">
        {/* Left Editorial Visual Showcase */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative hidden overflow-hidden rounded-3xl glass-panel border-gradient-glow p-8 lg:col-span-6 lg:flex lg:flex-col lg:justify-between"
        >
          <img
            src="/samples/neon-portrait.jpg"
            alt="AAKSHA Studio Editorial Portrait"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090F] via-[#09090F]/75 to-[#15131C]/50" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full glass-pill px-3.5 py-1.5 text-xs font-medium text-white/90">
              <Sparkles className="h-3.5 w-3.5 text-[#FF72A8]" />
              AAKSHA Photographer Studio
            </div>
            <h2 className="mt-6 font-display text-4xl font-bold leading-tight text-white">
              Your Lens.{' '}
              <span className="text-gradient-brand block">Personalized AI Coaching.</span>
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">
              Sign in securely with a 6-digit OTP to sync your personalized pose goals, saved Color
              Studio grades, and shot progression analytics across every session.
            </p>
          </div>

          <div className="relative z-10 space-y-3">
            {[
              'Passwordless 6-digit Email or SMS OTP with 5-minute expiry',
              'Tailored AI pose & framing feedback matched to your genre',
              'Full Color Studio grading history & shot quality metrics',
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-2.5 rounded-2xl bg-[#09090F]/70 px-4 py-2.5 text-xs text-white/85 ring-1 ring-white/10 backdrop-blur-md"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF72A8]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right Auth Form Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center justify-center lg:col-span-6"
        >
          <div className="w-full max-w-md rounded-3xl glass-panel border-gradient-glow p-6 sm:p-8">
            {currentUser ? (
              <div className="space-y-5 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#FF72A8] via-[#A855F7] to-[#FFB36B] font-display text-xl font-bold text-[#09090F] shadow-neonPink">
                  {currentUser.initials}
                </div>
                <div>
                  <h1 className="font-display text-2xl font-bold text-white">
                    Signed in as {currentUser.name}
                  </h1>
                  <p className="mt-1 text-xs text-white/60">
                    {currentUser.email || currentUser.phone}
                  </p>
                  {currentUser.verified && (
                    <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-400/35">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified via{' '}
                      {currentUser.authProvider === 'otp-phone' ? 'Phone OTP' : 'Email OTP'}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2.5 pt-2">
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-5 py-3 text-xs font-semibold text-[#09090F] shadow-neonPink transition hover:brightness-110"
                  >
                    Open AI Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="rounded-full glass-pill px-5 py-3 text-xs font-semibold text-white/80 transition hover:text-white"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-white">
                      {authTab === 'otp'
                        ? otpStep === 'verify'
                          ? 'Enter Verification Code'
                          : 'OTP Sign In'
                        : passwordMode === 'signin'
                          ? 'Welcome Back'
                          : 'Create Studio Account'}
                    </h1>
                    <p className="mt-1 text-xs text-white/60">
                      {authTab === 'otp'
                        ? otpStep === 'verify'
                          ? `We sent a 6-digit code to ${maskedTarget}`
                          : 'Instant passwordless sign-in with one-time passcode'
                        : passwordMode === 'signin'
                          ? 'Sign in with your studio email & password'
                          : 'Set up your personal AAKSHA coaching profile'}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF72A8]/25 to-[#A855F7]/25 ring-1 ring-white/15">
                    <Aperture className="h-5 w-5 text-[#FF72A8]" />
                  </div>
                </div>

                {/* Primary Auth Method Switcher (OTP vs Password) */}
                <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-[#09090F]/80 p-1 ring-1 ring-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('otp');
                      setError(null);
                      setStatusNote(null);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition ${
                      authTab === 'otp'
                        ? 'bg-gradient-to-r from-[#FF72A8]/30 to-[#A855F7]/30 text-white ring-1 ring-[#FF72A8]/50'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    OTP Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('password');
                      setError(null);
                      setStatusNote(null);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition ${
                      authTab === 'password'
                        ? 'bg-gradient-to-r from-[#FF72A8]/30 to-[#A855F7]/30 text-white ring-1 ring-[#FF72A8]/50'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Password
                  </button>
                </div>

                {authTab === 'otp' ? (
                  otpStep === 'request' ? (
                    <form onSubmit={requestOtp} className="space-y-4">
                      {/* Email vs Phone OTP Channel */}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setOtpChannel('email');
                            setError(null);
                          }}
                          className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-medium transition ${
                            otpChannel === 'email'
                              ? 'bg-white/10 text-white ring-1 ring-[#FF72A8]/55'
                              : 'bg-[#09090F]/60 text-white/55 ring-1 ring-white/10 hover:text-white'
                          }`}
                        >
                          <Mail className="h-3.5 w-3.5 text-[#FF72A8]" />
                          Email OTP
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOtpChannel('phone');
                            setError(null);
                          }}
                          className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-medium transition ${
                            otpChannel === 'phone'
                              ? 'bg-white/10 text-white ring-1 ring-[#A855F7]/55'
                              : 'bg-[#09090F]/60 text-white/55 ring-1 ring-white/10 hover:text-white'
                          }`}
                        >
                          <Smartphone className="h-3.5 w-3.5 text-[#A855F7]" />
                          Phone OTP
                        </button>
                      </div>

                      <div>
                        <label
                          htmlFor="otp-name"
                          className="mb-1.5 block text-xs font-medium text-white/75"
                        >
                          Display Name <span className="text-white/40">(optional)</span>
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                          <input
                            id="otp-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Aarav Sharma"
                            autoComplete="name"
                            className="w-full rounded-2xl border border-white/10 bg-[#09090F]/90 py-3 pl-10 pr-4 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FF72A8]/60 focus:ring-2 focus:ring-[#FF72A8]/20"
                          />
                        </div>
                      </div>

                      {otpChannel === 'email' ? (
                        <div>
                          <label
                            htmlFor="otp-email"
                            className="mb-1.5 block text-xs font-medium text-white/75"
                          >
                            Email Address
                          </label>
                          <div className="relative">
                            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                            <input
                              id="otp-email"
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@studio.com"
                              autoComplete="email"
                              className="w-full rounded-2xl border border-white/10 bg-[#09090F]/90 py-3 pl-10 pr-4 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FF72A8]/60 focus:ring-2 focus:ring-[#FF72A8]/20"
                            />
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label
                            htmlFor="otp-phone"
                            className="mb-1.5 block text-xs font-medium text-white/75"
                          >
                            Mobile Number (with country code)
                          </label>
                          <div className="relative">
                            <Smartphone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                            <input
                              id="otp-phone"
                              type="tel"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="+91 98765 43210"
                              autoComplete="tel"
                              className="w-full rounded-2xl border border-white/10 bg-[#09090F]/90 py-3 pl-10 pr-4 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#A855F7]/60 focus:ring-2 focus:ring-[#A855F7]/20"
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs">
                        <label className="flex cursor-pointer items-center gap-2 text-white/65">
                          <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className="h-3.5 w-3.5 rounded accent-[#FF72A8]"
                          />
                          Keep me signed in
                        </label>
                        <button
                          type="button"
                          onClick={handleGuestContinue}
                          className="font-medium text-[#FF72A8] transition hover:underline"
                        >
                          Continue as Guest
                        </button>
                      </div>

                      {error && (
                        <div className="rounded-2xl bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200 ring-1 ring-rose-500/30">
                          {error}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isSendingOtp}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-6 py-3.5 text-xs font-semibold text-[#09090F] shadow-neonPink transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
                      >
                        {isSendingOtp ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Sending 6-Digit Code...</span>
                          </>
                        ) : (
                          <>
                            <span>Send 6-Digit OTP</span>
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </form>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void verifyOtpCode(otpDigits.join(''));
                      }}
                      className="space-y-4"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setOtpStep('request');
                          setError(null);
                          setStatusNote(null);
                          setDevPreviewCode(null);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-white/65 transition hover:text-white"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Change {otpChannel === 'email' ? 'email address' : 'phone number'}
                      </button>

                      {/* 6-Digit Segmented OTP Input */}
                      <div>
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="font-medium text-white/75">6-Digit Passcode</span>
                          <span
                            className={`inline-flex items-center gap-1 font-mono text-[11px] ${
                              expiresIn > 0 ? 'text-[#FFB36B]' : 'text-rose-300'
                            }`}
                          >
                            <Clock className="h-3 w-3" />
                            {expiresIn > 0
                              ? `Expires in ${formatCountdown(expiresIn)}`
                              : 'Code expired'}
                          </span>
                        </div>

                        <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                          {otpDigits.map((digit, idx) => (
                            <input
                              key={idx}
                              ref={(el) => {
                                digitRefs.current[idx] = el;
                              }}
                              type="text"
                              inputMode="numeric"
                              autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                              maxLength={6}
                              value={digit}
                              onChange={(e) => handleDigitChange(idx, e.target.value)}
                              onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                              onPaste={handleDigitPaste}
                              aria-label={`OTP digit ${idx + 1}`}
                              className="h-12 w-full rounded-2xl border border-white/15 bg-[#09090F]/95 text-center font-mono text-lg font-bold text-white outline-none transition focus:border-[#FF72A8] focus:ring-2 focus:ring-[#FF72A8]/30 sm:h-13"
                            />
                          ))}
                        </div>
                      </div>

                      {statusNote && (
                        <div className="rounded-2xl bg-white/[0.04] px-3.5 py-2.5 text-[11px] text-white/75 ring-1 ring-white/10">
                          {statusNote}
                        </div>
                      )}

                      {/* Transparent Dev-Inbox Helper when no SMTP/SMS provider key is set */}
                      {deliveryMode === 'dev-inbox' && devPreviewCode && (
                        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#A855F7]/12 px-3.5 py-2.5 text-xs ring-1 ring-[#A855F7]/35">
                          <div>
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#FFB36B]">
                              Local Dev OTP Inbox
                            </div>
                            <div className="mt-0.5 font-mono text-sm font-bold tracking-[0.22em] text-white">
                              {devPreviewCode}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleFillDevCode}
                            className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/20"
                          >
                            Auto-Fill
                          </button>
                        </div>
                      )}

                      {error && (
                        <div className="rounded-2xl bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200 ring-1 ring-rose-500/30">
                          {error}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isVerifyingOtp || otpDigits.join('').length !== 6}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-6 py-3.5 text-xs font-semibold text-[#09090F] shadow-neonPink transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isVerifyingOtp ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Verifying Code...</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-4 w-4" />
                            <span>Verify & Sign In</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center justify-between pt-1 text-xs">
                        <span className="text-white/50">Didn&apos;t receive it?</span>
                        <button
                          type="button"
                          disabled={resendIn > 0 || isSendingOtp}
                          onClick={() => void requestOtp()}
                          className="inline-flex items-center gap-1.5 font-semibold text-[#FF72A8] transition hover:underline disabled:cursor-not-allowed disabled:text-white/35 disabled:no-underline"
                        >
                          <RefreshCw className={`h-3 w-3 ${isSendingOtp ? 'animate-spin' : ''}`} />
                          {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend OTP'}
                        </button>
                      </div>
                    </form>
                  )
                ) : (
                  <>
                    {/* Password Mode Switcher */}
                    <div className="mb-4 flex gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setPasswordMode('signin');
                          setError(null);
                        }}
                        className={`font-semibold transition ${
                          passwordMode === 'signin'
                            ? 'text-[#FF72A8] underline underline-offset-4'
                            : 'text-white/55 hover:text-white'
                        }`}
                      >
                        Existing Account
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPasswordMode('signup');
                          setError(null);
                        }}
                        className={`font-semibold transition ${
                          passwordMode === 'signup'
                            ? 'text-[#FF72A8] underline underline-offset-4'
                            : 'text-white/55 hover:text-white'
                        }`}
                      >
                        Create Account
                      </button>
                    </div>

                    <form onSubmit={handlePasswordSubmit} className="space-y-4">
                      {passwordMode === 'signup' && (
                        <div>
                          <label
                            htmlFor="auth-name"
                            className="mb-1.5 block text-xs font-medium text-white/75"
                          >
                            Full Name
                          </label>
                          <div className="relative">
                            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                            <input
                              id="auth-name"
                              type="text"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Aarav Sharma"
                              className="w-full rounded-2xl border border-white/10 bg-[#09090F]/90 py-3 pl-10 pr-4 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FF72A8]/60 focus:ring-2 focus:ring-[#FF72A8]/20"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="auth-email"
                          className="mb-1.5 block text-xs font-medium text-white/75"
                        >
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                          <input
                            id="auth-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@studio.com"
                            autoComplete="email"
                            className="w-full rounded-2xl border border-white/10 bg-[#09090F]/90 py-3 pl-10 pr-4 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FF72A8]/60 focus:ring-2 focus:ring-[#FF72A8]/20"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="auth-password"
                          className="mb-1.5 block text-xs font-medium text-white/75"
                        >
                          Password
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                          <input
                            id="auth-password"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            autoComplete={
                              passwordMode === 'signin' ? 'current-password' : 'new-password'
                            }
                            className="w-full rounded-2xl border border-white/10 bg-[#09090F]/90 py-3 pl-10 pr-11 text-sm text-white placeholder-white/30 outline-none transition focus:border-[#FF72A8]/60 focus:ring-2 focus:ring-[#FF72A8]/20"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-white/45 transition hover:text-white"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <label className="flex cursor-pointer items-center gap-2 text-white/65">
                          <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className="h-3.5 w-3.5 rounded accent-[#FF72A8]"
                          />
                          Keep me signed in
                        </label>
                        <button
                          type="button"
                          onClick={handleGuestContinue}
                          className="font-medium text-[#FF72A8] transition hover:underline"
                        >
                          Continue as Guest
                        </button>
                      </div>

                      {error && (
                        <div className="rounded-2xl bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200 ring-1 ring-rose-500/30">
                          {error}
                        </div>
                      )}

                      <button
                        type="submit"
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-6 py-3.5 text-xs font-semibold text-[#09090F] shadow-neonPink transition hover:brightness-110 active:scale-[0.99]"
                      >
                        <span>
                          {passwordMode === 'signin' ? 'Sign In to Studio' : 'Create Account'}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  </>
                )}
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
