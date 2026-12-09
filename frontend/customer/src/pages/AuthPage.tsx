// Reading this as: Editorial cream-and-maroon luxury Sign In & Create Account screens for Sakshi Clothing patrons. Dials: VARIANCE [8] / MOTION [6] / DENSITY [4].

import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Navigate, Link } from 'react-router-dom';
import { useSignIn, useSignUp, useUser } from '@clerk/clerk-react';
import { toast } from 'sonner';
import './AuthPage.css';

type AuthView = 'signin' | 'signup' | 'forgot' | 'otp';

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
  code?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const scorePassword = (pwd: string): { score: number; label: 'Weak' | 'Medium' | 'Good' | 'Strong'; color: string } => {
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) return { score: Math.max(1, pwd ? 1 : 0), label: 'Weak', color: 'var(--danger)' };
  if (score === 2) return { score: 2, label: 'Medium', color: 'var(--warning)' };
  if (score === 3) return { score: 3, label: 'Good', color: 'var(--success)' };
  return { score: 4, label: 'Strong', color: 'var(--success)' };
};

const friendlyAuthError = (err: any, fallback: string): string => {
  const code = err?.errors?.[0]?.code || '';
  const msg = String(err?.errors?.[0]?.longMessage || err?.errors?.[0]?.message || err?.message || '').toLowerCase();

  if (msg.includes('timed out') || msg.includes('waking')) {
    return 'The verification server took too long to respond. Please check your connection and tap Retry.';
  }
  if (code === 'form_password_incorrect' || msg.includes('password is incorrect')) {
    return 'Incorrect email or password. Double-check your details or tap Forgot password.';
  }
  if (code === 'form_identifier_not_found' || msg.includes('couldn\'t find your account')) {
    return 'We could not find an account with that email. Tap Create an account to join Sakshi Clothing.';
  }
  if (code === 'form_identifier_exists' || msg.includes('already exists') || msg.includes('taken')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code === 'form_password_pwned') {
    return 'Please choose a more unique password for your security.';
  }
  if (code === 'form_code_incorrect' || code === 'verification_expired' || msg.includes('incorrect code')) {
    return 'That verification code is incorrect or expired. Please request a fresh code.';
  }
  if (code === 'too_many_attempts' || msg.includes('too many')) {
    return 'Too many attempts detected. Please wait a moment and try again.';
  }
  return fallback;
};

/* ─── INLINE SVG ASSETS (Zero external font dependencies) ─────────────────── */
const IconMail = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="auth-shell__field-icon">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

const IconLock = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="auth-shell__field-icon">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const IconUser = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="auth-shell__field-icon">
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const IconEye = ({ open }: { open: boolean }) => open ? (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
) : (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const IconArrowRight = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

const IconArrowLeft = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5" />
    <path d="m12 19-7-7 7-7" />
  </svg>
);

const IconSearch = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

const IconBag = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
    <path d="M3 6h18" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);

const IconMenu = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="4" x2="20" y1="7" y2="7" />
    <line x1="4" x2="20" y1="12" y2="12" />
    <line x1="4" x2="20" y1="17" y2="17" />
  </svg>
);

const IconGoogleG = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const IconApple = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.7 9.05 7.4c1.32.07 2.23.73 2.98.75.98-.2 1.93-.78 2.96-.84 1.35.07 2.37.62 3.08 1.58-2.91 1.75-2.49 5.53.42 6.68-.51 1.38-1.15 2.72-1.44 4.71zM12.03 7.25c-.14-2.48 2.15-4.54 4.53-4.25.33 2.8-2.55 4.96-4.53 4.25z" />
  </svg>
);

const FloralSprig = ({ className }: { className: string }) => (
  <svg viewBox="0 0 120 120" fill="none" className={`auth-shell__sprig ${className}`} aria-hidden="true">
    <path d="M18 102C42 80 65 56 96 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M55 64C45 48 48 34 62 28C65 44 63 54 55 64Z" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.2" />
    <path d="M72 44C72 28 84 20 96 22C93 36 84 44 72 44Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.2" />
    <path d="M40 80C24 76 16 64 20 52C32 58 38 68 40 80Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.2" />
    <path d="M62 72C78 72 88 82 86 94C74 90 66 82 62 72Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="96" cy="18" r="5" fill="currentColor" fillOpacity="0.45" />
    <circle cx="80" cy="58" r="4" fill="currentColor" fillOpacity="0.35" />
    <circle cx="34" cy="40" r="3.2" fill="currentColor" fillOpacity="0.35" />
  </svg>
);

const HeartUnderline = () => (
  <svg viewBox="0 0 160 12" fill="none" className="auth-shell__heart-underline" aria-hidden="true">
    <path d="M4 7C48 3 96 4 148 7" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const AuthPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isSignedIn: clerkSignedIn, isLoaded: clerkLoaded } = useUser();
  const { signIn, setActive: signInSetActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: signUpSetActive, isLoaded: signUpLoaded } = useSignUp();

  const initialIsSignup = location.pathname.startsWith('/signup');
  const [view, setView] = useState<AuthView>(initialIsSignup ? 'signup' : 'signin');
  const [otpOrigin, setOtpOrigin] = useState<'signin-email' | 'signup' | 'forgot'>('signup');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => localStorage.getItem('sakshi_last_email') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => localStorage.getItem('sakshi_remember_me') !== 'false');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSlowNetwork, setIsSlowNetwork] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [clerkTimedOut, setClerkTimedOut] = useState(false);
  const [offerEmailOtpFallback, setOfferEmailOtpFallback] = useState(false);
  const [droppedDotsCount, setDroppedDotsCount] = useState(0);
  const [authSuccess, setAuthSuccess] = useState(false);

  const fullNameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const confirmRef = useRef<HTMLInputElement | null>(null);
  const termsRef = useRef<HTMLInputElement | null>(null);
  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  // Sync view when route changes directly
  useEffect(() => {
    if (view !== 'otp' && view !== 'forgot') {
      setView(location.pathname.startsWith('/signup') ? 'signup' : 'signin');
    }
  }, [location.pathname]);

  // 12s Clerk SDK initialization guard
  useEffect(() => {
    if (clerkLoaded) {
      setClerkTimedOut(false);
      return;
    }
    const timer = setTimeout(() => {
      setClerkTimedOut(true);
    }, 12000);
    return () => clearTimeout(timer);
  }, [clerkLoaded]);

  // 8s cold-start slow network feedback while an action is in flight
  useEffect(() => {
    if (!isLoading) {
      setIsSlowNetwork(false);
      return;
    }
    const timer = setTimeout(() => setIsSlowNetwork(true), 8000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  // Resend timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const isNativeApp =
    typeof window !== 'undefined' &&
    (Boolean((window as any).SakshiNativeApp) ||
      Boolean((window as any).Android) ||
      Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
      navigator.userAgent.includes('SakshiClothingAndroidApp') ||
      /\bwv\b|WebView/i.test(navigator.userAgent));

  const returnUrl =
    (location.state as any)?.from?.pathname || sessionStorage.getItem('authRedirectUrl') || '/';

  if (clerkLoaded && clerkSignedIn) {
    return <Navigate to={returnUrl} replace />;
  }

  const withTimeout = <T,>(promise: Promise<T>, ms = 60000, timeoutMsg: string): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const id = setTimeout(() => reject(new Error(timeoutMsg)), ms);
      promise
        .then((val) => {
          clearTimeout(id);
          resolve(val);
        })
        .catch((err) => {
          clearTimeout(id);
          reject(err);
        });
    });

  const switchMode = (nextMode: 'signin' | 'signup') => {
    setFormError('');
    setFieldErrors({});
    setOfferEmailOtpFallback(false);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setView(nextMode);
    navigate(nextMode === 'signup' ? '/signup' : '/login', { replace: true });
  };

  const focusFirstError = (errs: FieldErrors) => {
    const order: Array<[keyof FieldErrors, React.RefObject<HTMLInputElement | null>]> = [
      ['fullName', fullNameRef],
      ['email', emailRef],
      ['password', passwordRef],
      ['confirmPassword', confirmRef],
      ['terms', termsRef],
    ];
    for (const [key, ref] of order) {
      if (errs[key] && ref.current) {
        ref.current.focus();
        ref.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
        break;
      }
    }
  };

  const saveRememberedEmail = (cleanEmail: string) => {
    if (rememberMe) {
      localStorage.setItem('sakshi_last_email', cleanEmail);
      localStorage.setItem('sakshi_remember_me', 'true');
    } else {
      localStorage.removeItem('sakshi_last_email');
      localStorage.setItem('sakshi_remember_me', 'false');
    }
  };

  const triggerPasswordDrop = (pwdLen: number) => {
    const count = Math.min(Math.max(pwdLen || 6, 4), 10);
    setDroppedDotsCount(count);
    setPassword('');
    setTimeout(() => setDroppedDotsCount(0), 600);
  };

  const completeSession = async (sessionId: string | null, isSignup: boolean) => {
    setAuthSuccess(true);
    if (isSignup && signUpSetActive) {
      await signUpSetActive({ session: sessionId });
    } else if (signInSetActive) {
      await signInSetActive({ session: sessionId });
    }
    toast.success(isSignup ? 'Welcome to Sakshi Clothing!' : 'Welcome back to Sakshi Clothing!');
    sessionStorage.removeItem('authRedirectUrl');
    setTimeout(() => {
      window.location.href = returnUrl;
    }, 520);
  };

  // ─── 1. SIGN IN (Email + Password) ───────────────────────────────────────
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setOfferEmailOtpFallback(false);

    const cleanEmail = email.trim().toLowerCase();
    const errs: FieldErrors = {};
    if (!EMAIL_RE.test(cleanEmail)) {
      errs.email = 'Enter a valid email address.';
    }
    if (!password) {
      errs.password = 'Enter your password.';
    }
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      focusFirstError(errs);
      return;
    }

    if (!signInLoaded || !signIn) {
      setFormError('Sign-in service is still loading. Please tap Retry in a moment.');
      return;
    }

    setFieldErrors({});
    setIsLoading(true);
    saveRememberedEmail(cleanEmail);

    try {
      const res = await withTimeout(
        signIn.create({ identifier: cleanEmail, password }),
        60000,
        'Request timed out'
      );

      if (res.status === 'complete') {
        await completeSession(res.createdSessionId, false);
        return;
      }

      if (res.status === 'needs_first_factor') {
        const hasPasswordFactor = res.supportedFirstFactors?.some((f: any) => f.strategy === 'password');
        if (hasPasswordFactor) {
          const factorRes = await withTimeout(
            signIn.attemptFirstFactor({ strategy: 'password', password }),
            60000,
            'Request timed out'
          );
          if (factorRes.status === 'complete') {
            await completeSession(factorRes.createdSessionId, false);
            return;
          }
        } else {
          // Existing passwordless email-code user: guide smoothly into 6-digit email verification code
          await handleSendEmailOtp(cleanEmail);
          return;
        }
      }

      if (res.status === 'needs_second_factor') {
        await signIn.prepareSecondFactor({ strategy: 'email_code' });
        setOtp(['', '', '', '', '', '']);
        setOtpOrigin('signin-email');
        setView('otp');
        setResendCooldown(30);
        toast.success(`Verification code sent to ${cleanEmail}`);
        return;
      }

      setFormError('Additional verification is required. Please use your email verification code below.');
      setOfferEmailOtpFallback(true);
    } catch (err: any) {
      const code = err?.errors?.[0]?.code || '';
      triggerPasswordDrop(password.length);
      if (code === 'strategy_for_user_invalid' || code === 'form_param_nil') {
        setFormError('This account signs in using a one-time email code.');
        setOfferEmailOtpFallback(true);
      } else {
        setFormError(friendlyAuthError(err, 'Could not sign you in. Please verify your email and password.'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Fallback for existing OTP-only patrons
  const handleSendEmailOtp = async (overrideEmail?: string) => {
    const cleanEmail = (overrideEmail || email).trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      setFieldErrors({ email: 'Enter a valid email address.' });
      emailRef.current?.focus();
      return;
    }
    if (!signInLoaded || !signIn) return;
    setIsLoading(true);
    setFormError('');
    saveRememberedEmail(cleanEmail);
    try {
      await withTimeout(signIn.create({ strategy: 'email_code', identifier: cleanEmail }), 60000, 'Request timed out');
      setOtp(['', '', '', '', '', '']);
      setOtpOrigin('signin-email');
      setView('otp');
      setResendCooldown(30);
      toast.success(`Verification code sent to ${cleanEmail}`);
    } catch (err: any) {
      setFormError(friendlyAuthError(err, 'Could not send a verification code right now.'));
    } finally {
      setIsLoading(false);
    }
  };

  // ─── 2. CREATE ACCOUNT ───────────────────────────────────────────────────
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const errs: FieldErrors = {};

    if (cleanName.length < 2) {
      errs.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      errs.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    }
    if (confirmPassword !== password) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    if (!termsAccepted) {
      errs.terms = 'Please accept the Terms & Conditions and Privacy Policy to continue.';
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      focusFirstError(errs);
      return;
    }

    if (!signUpLoaded || !signUp) {
      setFormError('Registration service is still loading. Please try again shortly.');
      return;
    }

    setFieldErrors({});
    setIsLoading(true);
    saveRememberedEmail(cleanEmail);

    const nameParts = cleanName.split(/\s+/);
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ') || undefined;

    try {
      const res = await withTimeout(
        signUp.create({
          firstName,
          lastName,
          emailAddress: cleanEmail,
          password,
        }),
        60000,
        'Request timed out'
      );

      if (res.status === 'complete') {
        await completeSession(res.createdSessionId, true);
        return;
      }

      await withTimeout(
        signUp.prepareEmailAddressVerification({ strategy: 'email_code' }),
        60000,
        'Request timed out'
      );
      setOtp(['', '', '', '', '', '']);
      setOtpOrigin('signup');
      setView('otp');
      setResendCooldown(30);
      toast.success(`Verification code sent to ${cleanEmail}`);
    } catch (err: any) {
      setFormError(friendlyAuthError(err, 'Could not create your account. Please review your details.'));
    } finally {
      setIsLoading(false);
    }
  };

  // ─── 3. FORGOT PASSWORD ──────────────────────────────────────────────────
  const handleStartForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      const errs = { email: 'Enter your registered email address.' };
      setFieldErrors(errs);
      focusFirstError(errs);
      return;
    }
    if (!signInLoaded || !signIn) return;

    setFieldErrors({});
    setIsLoading(true);
    try {
      await withTimeout(
        signIn.create({ strategy: 'reset_password_email_code', identifier: cleanEmail }),
        60000,
        'Request timed out'
      );
      setOtp(['', '', '', '', '', '']);
      setPassword('');
      setOtpOrigin('forgot');
      setView('otp');
      setResendCooldown(30);
      toast.success(`Password reset code sent to ${cleanEmail}`);
    } catch (err: any) {
      setFormError(friendlyAuthError(err, 'Could not start password reset. Please verify your email address.'));
    } finally {
      setIsLoading(false);
    }
  };

  // ─── 4. OTP / EMAIL VERIFICATION & PASSWORD RESET COMPLETION ─────────────
  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) {
      const digits = val.replace(/\D/g, '').slice(0, 6).split('');
      const next = [...otp];
      digits.forEach((d, idx) => {
        if (idx < 6) next[idx] = d;
      });
      setOtp(next);
      otpInputsRef.current[Math.min(digits.length, 5)]?.focus();
      return;
    }
    const cleanChar = val.replace(/\D/g, '');
    const next = [...otp];
    next[index] = cleanChar;
    setOtp(next);
    if (cleanChar && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const code = otp.join('');
    if (code.length !== 6) {
      setFieldErrors({ code: 'Please enter all 6 digits of the code.' });
      return;
    }
    if (otpOrigin === 'forgot' && password.length < 8) {
      setFieldErrors({ password: 'New password must be at least 8 characters.' });
      passwordRef.current?.focus();
      return;
    }

    setFieldErrors({});
    setIsLoading(true);
    try {
      if (otpOrigin === 'signup') {
        const res = await withTimeout(
          signUp!.attemptEmailAddressVerification({ code }),
          60000,
          'Request timed out'
        );
        if (res.status === 'complete') {
          await completeSession(res.createdSessionId, true);
          return;
        }
      } else if (otpOrigin === 'forgot') {
        const res = await withTimeout(
          signIn!.attemptFirstFactor({ strategy: 'reset_password_email_code', code, password }),
          60000,
          'Request timed out'
        );
        if (res.status === 'complete') {
          toast.success('Password updated successfully!');
          await completeSession(res.createdSessionId, false);
          return;
        }
      } else {
        const res = await withTimeout(
          signIn!.attemptFirstFactor({ strategy: 'email_code', code }),
          60000,
          'Request timed out'
        );
        if (res.status === 'complete') {
          await completeSession(res.createdSessionId, false);
          return;
        }
      }
      setFormError('Verification did not complete. Please request a new code.');
    } catch (err: any) {
      setFormError(friendlyAuthError(err, 'Invalid or expired code. Please request a fresh one.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isLoading) return;
    const cleanEmail = email.trim().toLowerCase();
    setIsLoading(true);
    setFormError('');
    try {
      if (otpOrigin === 'signup') {
        await withTimeout(signUp!.prepareEmailAddressVerification({ strategy: 'email_code' }), 60000, 'Request timed out');
      } else if (otpOrigin === 'forgot') {
        await withTimeout(
          signIn!.create({ strategy: 'reset_password_email_code', identifier: cleanEmail }),
          60000,
          'Request timed out'
        );
      } else {
        await withTimeout(signIn!.create({ strategy: 'email_code', identifier: cleanEmail }), 60000, 'Request timed out');
      }
      setResendCooldown(30);
      toast.success('A new verification code has been sent.');
    } catch (err: any) {
      setFormError(friendlyAuthError(err, 'Unable to resend code right now.'));
    } finally {
      setIsLoading(false);
    }
  };

  // ─── 5. WEB OAUTH (Google & Apple — hidden in native Android WebView) ─────
  const handleOAuth = async (strategy: 'oauth_google' | 'oauth_apple') => {
    if (!signInLoaded || !signIn || isLoading) return;
    setFormError('');
    setIsLoading(true);
    try {
      await signIn.authenticateWithRedirect({
        strategy,
        redirectUrl: `${window.location.origin}/sso-callback`,
        redirectUrlComplete: returnUrl,
      });
    } catch (err: any) {
      setIsLoading(false);
      setFormError(friendlyAuthError(err, `${strategy === 'oauth_google' ? 'Google' : 'Apple'} sign-in is unavailable here.`));
    }
  };

  const isSignupView = view === 'signup';
  const strength = scorePassword(password);

  return (
    <div className="auth-shell">
      {/* Desktop-only 3D luxury silk & zari atelier backdrop */}
      <div className="auth-shell__bg-3d" aria-hidden="true">
        <span className="auth-shell__aura" />
        <span className="auth-shell__silk auth-shell__silk--1" />
        <span className="auth-shell__silk auth-shell__silk--2" />
        <span className="auth-shell__zari auth-shell__zari--1" />
        <span className="auth-shell__zari auth-shell__zari--2" />
        <span className="auth-shell__zari auth-shell__zari--3" />
        <span className="auth-shell__zari auth-shell__zari--4" />
      </div>
      <div className="auth-shell__stage">
        <div className="auth-shell__card">
          {/* ─── HEADER BAR (BRAND WORDMARK + SINGLE EXIT LINK) ─────────────── */}
          <header className="auth-shell__nav">
            <div className="auth-shell__nav-left">
              <div className="auth-shell__logo">
                <span className="auth-shell__logo-main">SAKSHI</span>
                <span className="auth-shell__logo-sub">CLOTHING</span>
              </div>
            </div>

            <Link to="/shop" className="auth-shell__continue-link">
              <span className="auth-shell__continue-full">Continue Shopping</span>
              <span className="auth-shell__continue-short">Shop</span>
              <IconArrowRight />
            </Link>
          </header>

          {/* ─── TWO-COLUMN SPLIT (STACKED ON PHONE & TABLET PORTRAIT) ────── */}
          <div className="auth-shell__body">
            {/* Editorial Hero Image (Mobile/Tablet) & Unique Atelier Sanctuary (Desktop >=1024px) */}
            <section
              className={`auth-shell__hero ${isSignupView ? 'auth-shell__hero--signup' : ''}`}
              aria-label={isSignupView ? 'Model wearing an ivory cream and gold embroidered suit' : 'Model wearing a deep maroon embroidered suit'}
            >
              <div className="auth-shell__cameo">
                <img
                  key={isSignupView ? 'hero-signup' : 'hero-signin'}
                  src={isSignupView ? '/images/auth/signup-hero-1200.webp' : '/images/auth/signin-hero-1200.webp'}
                  srcSet={
                    isSignupView
                      ? '/images/auth/signup-hero-700.webp 700w, /images/auth/signup-hero-1200.webp 1200w'
                      : '/images/auth/signin-hero-700.webp 700w, /images/auth/signin-hero-1200.webp 1200w'
                  }
                  sizes="(min-width: 1024px) 180px, 100vw"
                  alt={isSignupView ? 'Sakshi Clothing cream gold ethnic suit editorial' : 'Sakshi Clothing maroon ethnic suit editorial'}
                  width={1200}
                  height={1600}
                  loading="eager"
                  className="auth-shell__hero-img"
                />
              </div>

              <div className="auth-shell__atelier-copy">
                <span className="auth-shell__atelier-kicker">EST. SURAT &middot; ATELIER</span>
                <h2 className="auth-shell__atelier-title">
                  {isSignupView ? 'Join our world of timeless craft.' : 'Timeless craft, tailored for you.'}
                </h2>
                <p className="auth-shell__atelier-script">
                  {isSignupView ? 'Be a part of our family ♡' : 'Timeless Fashion, Yours ♡'}
                </p>
                <div className="auth-shell__atelier-meta">
                  <span>Handcrafted Drapes</span>
                  <span>&bull;</span>
                  <span>Direct Surat Dispatch</span>
                </div>
              </div>

              <div className="auth-shell__hero-scrim-bottom" aria-hidden="true" />

              {/* Script Tagline Overlay (Mobile/Tablet only) */}
              <p className="auth-shell__hero-tagline">
                {isSignupView ? (
                  <>
                    Be a part
                    <br />
                    of our fashion
                    <br />
                    family &#9825;
                  </>
                ) : (
                  <>
                    Timeless
                    <br />
                    Fashion,
                    <br />
                    Yours &#9825;
                  </>
                )}
                <HeartUnderline />
              </p>
            </section>

            {/* Cream-50 Form Sheet */}
            <section className="auth-shell__sheet">
              {/* Organic S-Wave curve ending over the hero photo */}
              <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="auth-shell__wave-cap" aria-hidden="true">
                <path d="M0,46 C260,86 520,10 820,28 C1120,46 1300,72 1440,34 L1440,80 L0,80 Z" fill="#FFF8F1" />
              </svg>

              {/* Decorative Floral Sprigs */}
              <FloralSprig className="auth-shell__sprig--tr" />
              <FloralSprig className="auth-shell__sprig--bl" />
              <FloralSprig className="auth-shell__sprig--br" />

              <div className="auth-shell__form-wrap" key={view}>
                {/* ─── INLINE ALERT / CLERK TIMEOUT BANNER ──────────────────── */}
                {(formError || (clerkTimedOut && !clerkLoaded)) && (
                  <div className="auth-shell__alert" role="alert">
                    <p style={{ margin: 0 }}>
                      {formError || 'Sign-in service is taking longer than expected to load.'}
                    </p>
                    <div className="auth-shell__alert-actions">
                      {clerkTimedOut && !clerkLoaded ? (
                        <button
                          type="button"
                          onClick={() => window.location.reload()}
                          className="auth-shell__inline-link"
                          style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontSize: 12 }}
                        >
                          Retry Loading
                        </button>
                      ) : offerEmailOtpFallback ? (
                        <button
                          type="button"
                          onClick={() => handleSendEmailOtp()}
                          disabled={isLoading}
                          className="auth-shell__inline-link"
                          style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontSize: 12 }}
                        >
                          Send a 6-digit email code instead
                        </button>
                      ) : null}
                      <a
                        href="https://api.whatsapp.com/send?phone=919316533660&text=Hello%20Sakshi%20Clothing%2C%20I%20need%20help%20signing%20in"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="auth-shell__inline-link"
                      >
                        WhatsApp Support
                      </a>
                    </div>
                  </div>
                )}

                {/* ─── VIEW 1: SIGN IN ("Welcome back") ────────────────────── */}
                {view === 'signin' && (
                  <form onSubmit={handleSignIn} noValidate aria-label="Sign In">
                    <h1 className="auth-shell__heading">Welcome back</h1>
                    <p className="auth-shell__sub">Sign in to continue your shopping journey</p>

                    <div className="auth-shell__fields">
                      <div className="auth-shell__field-group">
                        <label htmlFor="signin-email" className="auth-shell__label-sr">Email address</label>
                        <div
                          className={`auth-shell__field ${email ? 'auth-shell__field--filled' : ''} ${fieldErrors.email ? 'auth-shell__field--error' : ''
                            } ${isLoading ? 'auth-shell__field--disabled' : ''}`}
                        >
                          <IconMail />
                          <input
                            ref={emailRef}
                            id="signin-email"
                            type="email"
                            name="email"
                            inputMode="email"
                            autoComplete="email"
                            placeholder="Email address"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                            }}
                            disabled={isLoading}
                            className="auth-shell__input"
                            required
                          />
                        </div>
                        {fieldErrors.email && (
                          <p className="auth-shell__field-error" role="alert">{fieldErrors.email}</p>
                        )}
                      </div>

                      <div className="auth-shell__field-group auth-shell__field-wrap-rel">
                        <label htmlFor="signin-password" className="auth-shell__label-sr">Password</label>
                        <div
                          className={`auth-shell__field ${password ? 'auth-shell__field--filled' : ''} ${
                            authSuccess ? 'auth-shell__field--success' : fieldErrors.password ? 'auth-shell__field--error' : ''
                          } ${isLoading ? 'auth-shell__field--disabled' : ''}`}
                        >
                          <IconLock />
                          <input
                            ref={passwordRef}
                            id="signin-password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            autoComplete="current-password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                            }}
                            disabled={isLoading || authSuccess}
                            className="auth-shell__input"
                            required
                          />
                          {authSuccess ? (
                            <span className="auth-shell__success-check" aria-label="Verified">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="auth-shell__eye-btn"
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              onClick={() => setShowPassword((p) => !p)}
                            >
                              <IconEye open={showPassword} />
                            </button>
                          )}
                        </div>
                        {droppedDotsCount > 0 && (
                          <div className="auth-shell__drop-dots" aria-hidden="true">
                            {Array.from({ length: droppedDotsCount }).map((_, idx) => (
                              <span
                                key={idx}
                                className="auth-shell__drop-dot"
                                style={{ animationDelay: `${idx * 28}ms` }}
                              />
                            ))}
                          </div>
                        )}
                        {fieldErrors.password && (
                          <p className="auth-shell__field-error" role="alert">{fieldErrors.password}</p>
                        )}
                      </div>
                    </div>

                    <div className="auth-shell__row">
                      <label className="auth-shell__check">
                        <input
                          type="checkbox"
                          name="remember"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                        />
                        <span>Remember me</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setFormError('');
                          setFieldErrors({});
                          setView('forgot');
                        }}
                        className="auth-shell__text-link"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <div className="auth-shell__actions">
                      <button
                        type="submit"
                        disabled={isLoading || authSuccess}
                        className="auth-shell__btn auth-shell__btn--primary"
                      >
                        {authSuccess ? (
                          <span>Welcome back</span>
                        ) : isLoading ? (
                          <>
                            <span className="auth-shell__spin" aria-hidden="true" />
                            <span>Signing in...</span>
                          </>
                        ) : (
                          <>
                            <span>Sign In</span>
                            <IconArrowRight />
                          </>
                        )}
                      </button>

                      {isSlowNetwork && (
                        <p className="auth-shell__slow-note">Server is waking up, please wait…</p>
                      )}

                      {!isNativeApp && (
                        <>
                          <div className="auth-shell__or"><span>OR</span></div>
                          <div className="auth-shell__oauth-row">
                            <button
                              type="button"
                              data-oauth="google"
                              disabled={isLoading}
                              onClick={() => handleOAuth('oauth_google')}
                              className="auth-shell__btn auth-shell__btn--google"
                            >
                              <IconGoogleG />
                              <span>Continue with Google</span>
                            </button>
                            <button
                              type="button"
                              data-oauth="apple"
                              disabled={isLoading}
                              onClick={() => handleOAuth('oauth_apple')}
                              className="auth-shell__btn auth-shell__btn--apple"
                            >
                              <IconApple />
                              <span>Continue with Apple</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    <p className="auth-shell__switch">
                      New to Sakshi?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="auth-shell__text-link"
                        style={{ paddingBlock: 4, minHeight: 36 }}
                      >
                        Create an account
                      </button>
                    </p>
                  </form>
                )}

                {/* ─── VIEW 2: CREATE ACCOUNT ──────────────────────────────── */}
                {view === 'signup' && (
                  <form onSubmit={handleCreateAccount} noValidate aria-label="Create Account">
                    <h1 className="auth-shell__heading auth-shell__heading--signup">Create your account</h1>
                    <p className="auth-shell__sub auth-shell__sub--signup">
                      Join Sakshi Clothing for a personalized shopping experience
                    </p>

                    <div className="auth-shell__fields">
                      <div className="auth-shell__field-group">
                        <label htmlFor="signup-name" className="auth-shell__label-sr">Full name</label>
                        <div
                          className={`auth-shell__field ${fullName ? 'auth-shell__field--filled' : ''} ${fieldErrors.fullName ? 'auth-shell__field--error' : ''
                            } ${isLoading ? 'auth-shell__field--disabled' : ''}`}
                        >
                          <IconUser />
                          <input
                            ref={fullNameRef}
                            id="signup-name"
                            type="text"
                            name="fullName"
                            autoComplete="name"
                            placeholder="Full name"
                            value={fullName}
                            onChange={(e) => {
                              setFullName(e.target.value);
                              if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                            }}
                            disabled={isLoading}
                            className="auth-shell__input"
                            required
                          />
                        </div>
                        {fieldErrors.fullName && (
                          <p className="auth-shell__field-error" role="alert">{fieldErrors.fullName}</p>
                        )}
                      </div>

                      <div className="auth-shell__field-group">
                        <label htmlFor="signup-email" className="auth-shell__label-sr">Email address</label>
                        <div
                          className={`auth-shell__field ${email ? 'auth-shell__field--filled' : ''} ${fieldErrors.email ? 'auth-shell__field--error' : ''
                            } ${isLoading ? 'auth-shell__field--disabled' : ''}`}
                        >
                          <IconMail />
                          <input
                            ref={emailRef}
                            id="signup-email"
                            type="email"
                            name="email"
                            inputMode="email"
                            autoComplete="email"
                            placeholder="Email address"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                            }}
                            disabled={isLoading}
                            className="auth-shell__input"
                            required
                          />
                        </div>
                        {fieldErrors.email && (
                          <p className="auth-shell__field-error" role="alert">{fieldErrors.email}</p>
                        )}
                      </div>

                      <div className="auth-shell__field-group">
                        <label htmlFor="signup-password" className="auth-shell__label-sr">Password</label>
                        <div
                          className={`auth-shell__field ${password ? 'auth-shell__field--filled' : ''} ${fieldErrors.password ? 'auth-shell__field--error' : ''
                            } ${isLoading ? 'auth-shell__field--disabled' : ''}`}
                        >
                          <IconLock />
                          <input
                            ref={passwordRef}
                            id="signup-password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            autoComplete="new-password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                            }}
                            disabled={isLoading}
                            className="auth-shell__input"
                            required
                          />
                          <button
                            type="button"
                            className="auth-shell__eye-btn"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            onClick={() => setShowPassword((p) => !p)}
                          >
                            <IconEye open={showPassword} />
                          </button>
                        </div>
                        {fieldErrors.password && (
                          <p className="auth-shell__field-error" role="alert">{fieldErrors.password}</p>
                        )}
                      </div>

                      <div className="auth-shell__field-group">
                        <label htmlFor="signup-confirm" className="auth-shell__label-sr">Confirm password</label>
                        <div
                          className={`auth-shell__field ${confirmPassword ? 'auth-shell__field--filled' : ''} ${fieldErrors.confirmPassword ? 'auth-shell__field--error' : ''
                            } ${isLoading ? 'auth-shell__field--disabled' : ''}`}
                        >
                          <IconLock />
                          <input
                            ref={confirmRef}
                            id="signup-confirm"
                            type={showConfirmPassword ? 'text' : 'password'}
                            name="confirmPassword"
                            autoComplete="new-password"
                            placeholder="Confirm password"
                            value={confirmPassword}
                            onChange={(e) => {
                              setConfirmPassword(e.target.value);
                              if (fieldErrors.confirmPassword) {
                                setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                              }
                            }}
                            disabled={isLoading}
                            className="auth-shell__input"
                            required
                          />
                          <button
                            type="button"
                            className="auth-shell__eye-btn"
                            aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                            onClick={() => setShowConfirmPassword((p) => !p)}
                          >
                            <IconEye open={showConfirmPassword} />
                          </button>
                        </div>
                        {fieldErrors.confirmPassword && (
                          <p className="auth-shell__field-error" role="alert">{fieldErrors.confirmPassword}</p>
                        )}

                        {/* Live 4-Segment Strength Meter directly under Confirm Password */}
                        <div className="auth-shell__meter-wrap" aria-live="polite">
                          <div className="auth-shell__meter-bars">
                            {[1, 2, 3, 4].map((seg) => (
                              <span
                                key={seg}
                                className="auth-shell__meter-bar"
                                style={{
                                  backgroundColor:
                                    password && strength.score >= seg ? strength.color : 'var(--cream-200)',
                                }}
                              />
                            ))}
                          </div>
                          {password && (
                            <span className="auth-shell__meter-label" style={{ color: strength.color }}>
                              {strength.label}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div style={{ marginTop: 12 }}>
                      <label className="auth-shell__check auth-shell__check--terms">
                        <input
                          ref={termsRef}
                          type="checkbox"
                          checked={termsAccepted}
                          onChange={(e) => {
                            setTermsAccepted(e.target.checked);
                            if (fieldErrors.terms) setFieldErrors((p) => ({ ...p, terms: undefined }));
                          }}
                        />
                        <span>
                          I agree to the{' '}
                          <Link to="/terms" target="_blank" className="auth-shell__inline-link">
                            Terms &amp; Conditions
                          </Link>{' '}
                          and{' '}
                          <Link to="/privacy" target="_blank" className="auth-shell__inline-link">
                            Privacy Policy
                          </Link>
                        </span>
                      </label>
                      {fieldErrors.terms && (
                        <p className="auth-shell__field-error" role="alert">{fieldErrors.terms}</p>
                      )}
                    </div>

                    <div className="auth-shell__actions" style={{ marginTop: 16 }}>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="auth-shell__btn auth-shell__btn--primary"
                      >
                        {isLoading ? (
                          <>
                            <span className="auth-shell__spin" aria-hidden="true" />
                            <span>Creating account...</span>
                          </>
                        ) : (
                          <>
                            <span>Create Account</span>
                            <IconArrowRight />
                          </>
                        )}
                      </button>

                      {isSlowNetwork && (
                        <p className="auth-shell__slow-note">Server is waking up, please wait…</p>
                      )}

                      {!isNativeApp && (
                        <>
                          <div className="auth-shell__or"><span>OR</span></div>
                          <div className="auth-shell__oauth-row">
                            <button
                              type="button"
                              data-oauth="google"
                              disabled={isLoading}
                              onClick={() => handleOAuth('oauth_google')}
                              className="auth-shell__btn auth-shell__btn--google auth-shell__btn--compact-phone"
                            >
                              <IconGoogleG />
                              <span>Continue with Google</span>
                            </button>
                            <button
                              type="button"
                              data-oauth="apple"
                              disabled={isLoading}
                              onClick={() => handleOAuth('oauth_apple')}
                              className="auth-shell__btn auth-shell__btn--apple auth-shell__btn--compact-phone"
                            >
                              <IconApple />
                              <span>Continue with Apple</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    <p className="auth-shell__switch">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signin')}
                        className="auth-shell__text-link"
                        style={{ paddingBlock: 4, minHeight: 36 }}
                      >
                        Sign in
                      </button>
                    </p>
                  </form>
                )}

                {/* ─── VIEW 3: FORGOT PASSWORD ─────────────────────────────── */}
                {view === 'forgot' && (
                  <form onSubmit={handleStartForgotPassword} noValidate aria-label="Forgot Password">
                    <h1 className="auth-shell__heading">Reset password</h1>
                    <p className="auth-shell__sub">
                      Enter your email address to receive a 6-digit reset code.
                    </p>

                    <div className="auth-shell__fields">
                      <div className="auth-shell__field-group">
                        <label htmlFor="forgot-email" className="auth-shell__label-sr">Email address</label>
                        <div className={`auth-shell__field ${email ? 'auth-shell__field--filled' : ''} ${fieldErrors.email ? 'auth-shell__field--error' : ''}`}>
                          <IconMail />
                          <input
                            ref={emailRef}
                            id="forgot-email"
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            placeholder="Email address"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (fieldErrors.email) setFieldErrors({});
                            }}
                            className="auth-shell__input"
                            required
                          />
                        </div>
                        {fieldErrors.email && (
                          <p className="auth-shell__field-error" role="alert">{fieldErrors.email}</p>
                        )}
                      </div>
                    </div>

                    <div className="auth-shell__actions">
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="auth-shell__btn auth-shell__btn--primary"
                      >
                        {isLoading ? (
                          <>
                            <span className="auth-shell__spin" aria-hidden="true" />
                            <span>Sending code...</span>
                          </>
                        ) : (
                          <>
                            <span>Send Reset Code</span>
                            <IconArrowRight />
                          </>
                        )}
                      </button>
                    </div>

                    <p className="auth-shell__switch">
                      Remembered your password?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signin')}
                        className="auth-shell__text-link"
                        style={{ paddingBlock: 4, minHeight: 36 }}
                      >
                        Back to Sign in
                      </button>
                    </p>
                  </form>
                )}

                {/* ─── VIEW 4: 6-DIGIT EMAIL CODE VERIFICATION ─────────────── */}
                {view === 'otp' && (
                  <form onSubmit={handleVerifyOtp} noValidate aria-label="Verify Code">
                    <h1 className="auth-shell__heading">
                      {otpOrigin === 'forgot' ? 'Create new password' : 'Verify your email'}
                    </h1>
                    <p className="auth-shell__sub">
                      Enter the 6-digit verification code sent to <strong>{email}</strong>
                    </p>

                    <div className="auth-shell__otp-grid">
                      {otp.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            otpInputsRef.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                          pattern="[0-9]*"
                          maxLength={6}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          autoFocus={idx === 0}
                          aria-label={`Verification digit ${idx + 1}`}
                          className="auth-shell__otp-input"
                        />
                      ))}
                    </div>
                    {fieldErrors.code && (
                      <p className="auth-shell__field-error" role="alert" style={{ textAlign: 'center', marginBottom: 8 }}>
                        {fieldErrors.code}
                      </p>
                    )}

                    {otpOrigin === 'forgot' && (
                      <div className="auth-shell__field-group" style={{ marginTop: 12 }}>
                        <label htmlFor="reset-password" className="auth-shell__label-sr">New password</label>
                        <div className={`auth-shell__field ${password ? 'auth-shell__field--filled' : ''} ${fieldErrors.password ? 'auth-shell__field--error' : ''}`}>
                          <IconLock />
                          <input
                            ref={passwordRef}
                            id="reset-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder="New password"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              if (fieldErrors.password) setFieldErrors({});
                            }}
                            className="auth-shell__input"
                            required
                          />
                          <button
                            type="button"
                            className="auth-shell__eye-btn"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            onClick={() => setShowPassword((p) => !p)}
                          >
                            <IconEye open={showPassword} />
                          </button>
                        </div>
                        {fieldErrors.password && (
                          <p className="auth-shell__field-error" role="alert">{fieldErrors.password}</p>
                        )}
                      </div>
                    )}

                    <div className="auth-shell__actions">
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="auth-shell__btn auth-shell__btn--primary"
                      >
                        {isLoading ? (
                          <>
                            <span className="auth-shell__spin" aria-hidden="true" />
                            <span>Verifying...</span>
                          </>
                        ) : (
                          <>
                            <span>{otpOrigin === 'forgot' ? 'Reset Password & Sign In' : 'Verify & Continue'}</span>
                            <IconArrowRight />
                          </>
                        )}
                      </button>

                      {isSlowNetwork && (
                        <p className="auth-shell__slow-note">Server is waking up, please wait…</p>
                      )}
                    </div>

                    <div className="auth-shell__row" style={{ marginTop: 10 }}>
                      <button
                        type="button"
                        onClick={() => setView(otpOrigin === 'signup' ? 'signup' : 'signin')}
                        className="auth-shell__text-link"
                      >
                        Change details
                      </button>
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={resendCooldown > 0 || isLoading}
                        className="auth-shell__text-link"
                        style={{ opacity: resendCooldown > 0 ? 0.6 : 1 }}
                      >
                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                      </button>
                    </div>
                  </form>
                )}

                <p className="auth-shell__brand-lockup">
                  SAKSHI CLOTHING — FASHION &bull; TRADITION &bull; YOU
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
