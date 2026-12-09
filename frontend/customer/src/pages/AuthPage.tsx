// Reading this as: Luxury patron authentication sanctuary for Sakshi Clothing. Dials: VARIANCE [8] / MOTION [6] / DENSITY [4].

import React, { useState, useEffect, useRef } from 'react';
import { useLocation, Navigate, Link } from 'react-router-dom';
import { useSignIn, useSignUp, useUser } from '@clerk/clerk-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowRight, 
  ArrowLeft,
  Loader2, 
  ChevronLeft,
  ShieldCheck,
  Sparkles,
  Lock,
  RotateCw
} from 'lucide-react';
import { toast } from 'sonner';

export const AuthPage: React.FC = () => {
  const location = useLocation();
  const { isSignedIn: clerkSignedIn, isLoaded: clerkLoaded } = useUser();
  const { signIn, setActive: signInSetActive, isLoaded: signInLoaded } = useSignIn();
  const { signUp, setActive: signUpSetActive, isLoaded: signUpLoaded } = useSignUp();

  const [step, setStep] = useState<'start' | 'otp'>('start');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState(() => localStorage.getItem('sakshi_last_email') || '');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [clerkTimedOut, setClerkTimedOut] = useState(false);

  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  // 12-second safeguard if Clerk JS SDK fails to hydrate inside WebView
  useEffect(() => {
    if (clerkLoaded) {
      setClerkTimedOut(false);
      return;
    }
    const timer = setTimeout(() => {
      setClerkTimedOut(true);
      console.error('[AuthPage] Clerk authentication client timed out after 12s.');
    }, 12000);
    return () => clearTimeout(timer);
  }, [clerkLoaded]);

  // Check if running inside native Android WebView or Capacitor wrapper
  // Google OAuth intentionally blocks embedded WebViews with 403 disallowed_useragent
  const isNativeApp = typeof window !== 'undefined' && (
    Boolean((window as any).SakshiNativeApp) ||
    Boolean((window as any).Android) ||
    Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
    navigator.userAgent.includes('SakshiClothingAndroidApp') ||
    /wv|WebView/i.test(navigator.userAgent)
  );

  // Cooldown timer for OTP resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Destination to return after login
  const returnUrl = (location.state as any)?.from?.pathname || sessionStorage.getItem('authRedirectUrl') || '/';

  if (!clerkLoaded) {
    if (clerkTimedOut) {
      return (
        <div className="min-h-[100dvh] w-full bg-[#120F13] text-[#FAF8F5] flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-[#7B1E2B]/30 border border-[#C6A15B]/40 flex items-center justify-center text-[#C6A15B]">
            <ShieldCheck size={26} />
          </div>
          <div className="max-w-sm space-y-2">
            <h1 className="font-serif text-2xl text-white">Sign-In Service Unreachable</h1>
            <p className="text-xs text-[#A89FA9] leading-relaxed">
              Authentication is taking longer than expected to initialize. Please check your internet connection and tap Retry.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex-1 min-h-[48px] px-5 py-3 bg-[#7B1E2B] hover:bg-[#621721] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <RotateCw size={14} />
              <span>Retry</span>
            </button>
            <Link
              to="/shop"
              className="flex-1 min-h-[48px] px-5 py-3 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center justify-center"
            >
              Browse Store
            </Link>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-[100dvh] w-full bg-[#120F13] flex items-center justify-center">
        <Loader2 className="text-[#C6A15B] animate-spin" size={32} />
      </div>
    );
  }

  if (clerkSignedIn) {
    return <Navigate to={returnUrl} replace />;
  }

  // Google OAuth (Web/Browser only — hidden in Android WebView to prevent 403)
  const handleGoogle = async () => {
    if (!signInLoaded || !signIn) return;
    setError('');
    try {
      await signIn.authenticateWithRedirect({
        strategy: 'oauth_google',
        redirectUrl: `${window.location.origin}/sso-callback`,
        redirectUrlComplete: returnUrl,
      });
    } catch (err: any) {
      setError(err.errors?.[0]?.longMessage || 'Google sign-in is unavailable in this environment.');
    }
  };

  // Apple OAuth
  const handleApple = async () => {
    if (!signInLoaded || !signIn) return;
    setError('');
    try {
      await signIn.authenticateWithRedirect({
        strategy: 'oauth_apple',
        redirectUrl: `${window.location.origin}/sso-callback`,
        redirectUrlComplete: returnUrl,
      });
    } catch (err: any) {
      setError(err.errors?.[0]?.longMessage || 'Apple sign-in is unavailable in this environment.');
    }
  };

  // 15-second strict timeout helper to guarantee the login spinner NEVER hangs indefinitely
  const withTimeout = <T,>(promise: Promise<T>, ms = 15000, fallbackMessage: string): Promise<T> => {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(fallbackMessage));
      }, ms);

      promise
        .then((res) => {
          clearTimeout(timer);
          resolve(res);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  };

  // Send OTP
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!signInLoaded || !signIn || !signUpLoaded || !signUp) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    setError('');
    localStorage.setItem('sakshi_last_email', cleanEmail);

    try {
      await withTimeout(
        signIn.create({ strategy: 'email_code', identifier: cleanEmail }),
        15000,
        'Verification server took longer than 15s to respond. Please tap Retry or reach out to our concierge.'
      );
      setMode('signin');
      setStep('otp');
      setResendCooldown(30);
      toast.success(`Verification code sent to ${cleanEmail}`);
    } catch (err: any) {
      const code = err.errors?.[0]?.code;
      if (code === 'form_identifier_not_found') {
        try {
          await withTimeout(
            signUp.create({ emailAddress: cleanEmail }),
            15000,
            'Account registration took longer than 15s to respond. Please tap Retry.'
          );
          await withTimeout(
            signUp.prepareEmailAddressVerification({ strategy: 'email_code' }),
            15000,
            'Verification dispatch took longer than 15s. Please tap Retry.'
          );
          setMode('signup');
          setStep('otp');
          setResendCooldown(30);
          toast.success(`Verification code sent to ${cleanEmail}`);
        } catch (signUpErr: any) {
          setError(signUpErr.errors?.[0]?.longMessage || signUpErr.message || 'Failed to send verification code. Please verify your email.');
        }
      } else {
        setError(err.errors?.[0]?.longMessage || err.message || 'Failed to send verification code. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isLoading) return;
    setIsLoading(true);
    setError('');
    try {
      if (mode === 'signin') {
        await withTimeout(
          signIn!.create({ strategy: 'email_code', identifier: email }),
          15000,
          'Resend request timed out after 15s. Please tap Retry.'
        );
      } else {
        await withTimeout(
          signUp!.prepareEmailAddressVerification({ strategy: 'email_code' }),
          15000,
          'Resend request timed out after 15s. Please tap Retry.'
        );
      }
      setResendCooldown(30);
      toast.success('A fresh verification code has been dispatched.');
    } catch (err: any) {
      setError(err.errors?.[0]?.longMessage || err.message || 'Could not resend code. Please wait.');
    } finally {
      setIsLoading(false);
    }
  };

  // OTP inputs handling: auto-advance & paste
  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) {
      // Pasting full code
      const pasted = val.replace(/\D/g, '').slice(0, 6).split('');
      const newOtp = [...otp];
      pasted.forEach((char, i) => {
        if (i < 6) newOtp[i] = char;
      });
      setOtp(newOtp);
      const nextIdx = Math.min(pasted.length, 5);
      otpInputsRef.current[nextIdx]?.focus();
      return;
    }

    const cleanChar = val.replace(/\D/g, '');
    const newOtp = [...otp];
    newOtp[index] = cleanChar;
    setOtp(newOtp);

    if (cleanChar && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  // Verify OTP
  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const fullOtp = otp.join('');
    if (fullOtp.length !== 6) {
      setError('Please enter all 6 digits of the code.');
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      if (mode === 'signin') {
        const result = await withTimeout(
          signIn!.attemptFirstFactor({ strategy: 'email_code', code: fullOtp }),
          15000,
          'Code verification timed out after 15s. Please tap Retry.'
        );
        if (result.status === 'complete') {
          await signInSetActive!({ session: result.createdSessionId });
          toast.success('Welcome back to Sakshi Clothing!');
          sessionStorage.removeItem('authRedirectUrl');
          window.location.href = returnUrl;
        }
      } else {
        const result = await withTimeout(
          signUp!.attemptEmailAddressVerification({ code: fullOtp }),
          15000,
          'Code verification timed out after 15s. Please tap Retry.'
        );
        if (result.status === 'complete') {
          await signUpSetActive!({ session: result.createdSessionId });
          toast.success('Welcome to Sakshi Clothing!');
          sessionStorage.removeItem('authRedirectUrl');
          window.location.href = returnUrl;
        }
      }
    } catch (err: any) {
      setError(err.errors?.[0]?.longMessage || err.message || 'Invalid or expired code. Please request a new one.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#120F13] text-[#FAF8F5] flex flex-col justify-between antialiased selection:bg-[#7B1E2B] selection:text-white">
      
      {/* ─── 1. SLIM NON-COLLIDING HEADER ROW (3-COLUMN GRID) ────────────── */}
      <header 
        className="w-full max-w-7xl mx-auto px-3 sm:px-8 py-3 grid grid-cols-3 items-center border-b border-white/10 shrink-0"
        style={{
          paddingTop: 'calc(var(--safe-top, 0px) + 0.65rem)'
        }}
      >
        <div className="flex items-center justify-start">
          <Link
            to="/"
            className="w-10 h-10 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 active:scale-95 transition-all min-h-[44px] min-w-[44px]"
            aria-label="Back to store"
          >
            <ArrowLeft size={18} />
          </Link>
        </div>

        {/* Centered Brand Title (Guaranteed Centered, Never Squeezed) */}
        <div className="flex items-center justify-center">
          <Link to="/" className="flex flex-col items-center group">
            <span className="font-serif tracking-[0.2em] text-xl sm:text-2xl font-bold text-white group-hover:text-[#C6A15B] transition-colors leading-none">
              SAKSHI
            </span>
            <span className="tracking-[0.3em] text-[7.5px] uppercase text-[#C6A15B] font-semibold mt-1">
              SURAT ATELIER
            </span>
          </Link>
        </div>

        {/* Skip to Browse */}
        <div className="flex items-center justify-end">
          <Link
            to="/shop"
            className="text-xs text-white/70 hover:text-[#C6A15B] font-medium tracking-wider uppercase px-3 py-2 rounded-lg hover:bg-white/5 transition-all min-h-[44px] flex items-center"
          >
            Skip
          </Link>
        </div>
      </header>

      {/* ─── 2. MAIN WORKSPACE (SPLIT ON DESKTOP, COMPACT ON MOBILE/TABLET) ─ */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-8 py-4 sm:py-8 lg:py-10 flex items-center justify-center">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-center">
          
          {/* Mobile Brand Gradient Strip (Compact) */}
          <div className="lg:hidden w-full max-w-[420px] mx-auto px-5 py-4 rounded-2xl bg-gradient-to-r from-[#261C28] via-[#37142E] to-[#1D161F] border border-[#3E2B40] flex items-center justify-between gap-3">
            <div className="text-left">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-[#C6A15B] block">
                Patron Access · Surat
              </span>
              <p className="font-serif text-sm text-white font-medium mt-0.5">
                Orders, GST Invoices & Rewards
              </p>
            </div>
            <Sparkles size={18} className="text-[#C6A15B] shrink-0" />
          </div>

          {/* Left Editorial Panel (Tablet/Desktop Only) */}
          <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-10 rounded-3xl bg-gradient-to-br from-[#261C28] via-[#1D161F] to-[#120F13] border border-[#3E2B40] shadow-2xl min-h-[520px]">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#7B1E2B]/40 text-[#C6A15B] text-[10px] font-bold tracking-widest uppercase border border-[#7B1E2B]/50">
                <Sparkles size={12} />
                <span>Patron Privileges</span>
              </span>
              <h2 className="font-serif text-3xl xl:text-4xl font-normal text-white leading-tight">
                Handcrafted sarees, couture kurtis & micro-plated jewels.
              </h2>
              <p className="text-xs text-[#A89FA9] leading-relaxed">
                Sign in with your email to view order status, download computerized GST tax invoices, save your favorite drapes, and redeem reward points.
              </p>
            </div>

            <div className="pt-8 border-t border-white/10 space-y-2 text-xs text-[#DDD6DF]">
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={16} className="text-[#C6A15B] shrink-0" />
                <span>One-time password directly to your inbox</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Lock size={15} className="text-[#C6A15B] shrink-0" />
                <span>Encrypted session tokens managed via Clerk</span>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Authentication Card */}
          <div className="w-full lg:col-span-6 flex justify-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="w-full max-w-[420px] bg-[#1E1920] border border-[#3E2B40] rounded-3xl p-6 sm:p-9 shadow-2xl text-center"
            >
              {/* Card Header */}
              <div className="mb-6 text-center">
                {step === 'otp' && (
                  <button
                    type="button"
                    onClick={() => { setStep('start'); setError(''); }}
                    className="inline-flex items-center gap-1 text-xs text-[#C6A15B] hover:text-white transition-colors mb-3 font-semibold min-h-[44px]"
                  >
                    <ChevronLeft size={14} /> Back to email
                  </button>
                )}

                <h1 className="text-2xl sm:text-3xl font-serif font-normal text-white tracking-tight">
                  {step === 'start' ? 'Sign In or Join' : 'Verify One-Time Code'}
                </h1>
                <p className="text-xs text-[#A89FA9] mt-1.5 leading-relaxed">
                  {step === 'start'
                    ? 'Enter your email to receive a private verification code.'
                    : `Enter the 6-digit code dispatched to ${email}`}
                </p>
              </div>

              {/* Error Alert with Retry Action & Concierge Support Link */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-4 p-3.5 bg-rose-950/80 border border-rose-800/60 rounded-xl text-rose-200 text-xs text-left leading-relaxed space-y-2.5"
                  >
                    <p>{error}</p>
                    <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-rose-800/40 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          if (step === 'start') {
                            handleSendOtp();
                          } else {
                            handleVerifyOtp();
                          }
                        }}
                        disabled={isLoading}
                        className="text-[#C6A15B] font-semibold hover:underline flex items-center gap-1 min-h-[32px]"
                      >
                        <RotateCw size={12} className={isLoading ? 'animate-spin' : ''} />
                        <span>Tap to Retry</span>
                      </button>
                      <span className="text-white/30">•</span>
                      <a
                        href="https://api.whatsapp.com/send?phone=919316533660&text=Hello%20Sakshi%20Clothing%2C%20I%20need%20help%20signing%20into%20my%20account"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-white/80 hover:text-white underline min-h-[32px] flex items-center"
                      >
                        Contact Concierge Support
                      </a>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Step 1: Start (Email Primary, OAuth Secondary on Web) */}
              {step === 'start' && (
                <div className="space-y-4">
                  
                  {/* Email Primary Form */}
                  <form onSubmit={handleSendOtp} className="space-y-3.5">
                    <div className="space-y-1.5 text-left">
                      <label htmlFor="auth-email" className="text-[11px] font-semibold text-[#DDD6DF] tracking-wider uppercase">
                        Email Address
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="yourname@domain.com"
                        required
                        className="w-full px-4 py-3 bg-[#140F16] border border-[#3E2B40] focus:border-[#C6A15B] rounded-xl text-base sm:text-sm text-white placeholder-[#7A727C] focus:outline-none transition-colors min-h-[48px]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading || !email}
                      className="w-full py-3.5 px-4 bg-[#7B1E2B] hover:bg-[#621721] text-white border border-[#C6A15B]/30 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99] min-h-[48px]"
                    >
                      {isLoading ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <>
                          <span>Send Verification Code</span>
                          <ArrowRight size={14} />
                        </>
                      )}
                    </button>
                  </form>

                  {/* Secondary OAuth: Only rendered on Desktop / Standard Web where not blocked */}
                  {!isNativeApp && (
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-px bg-[#3E2B40]" />
                        <span className="text-[10px] text-[#A89FA9] uppercase tracking-wider font-semibold">or continue with</span>
                        <div className="flex-1 h-px bg-[#3E2B40]" />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={handleGoogle}
                          disabled={isLoading}
                          className="flex items-center justify-center gap-2 py-2.5 px-3 bg-white hover:bg-stone-100 text-[#1A1A1A] rounded-xl text-xs font-semibold transition-all shadow-xs min-h-[44px]"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                          </svg>
                          <span>Google</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleApple}
                          disabled={isLoading}
                          className="flex items-center justify-center gap-2 py-2.5 px-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold border border-white/15 transition-all min-h-[44px]"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.7 9.05 7.4c1.32.07 2.23.73 2.98.75.98-.2 1.93-.78 2.96-.84 1.35.07 2.37.62 3.08 1.58-2.91 1.75-2.49 5.53.42 6.68-.51 1.38-1.15 2.72-1.44 4.71zM12.03 7.25c-.14-2.48 2.15-4.54 4.53-4.25.33 2.8-2.55 4.96-4.53 4.25z"/>
                          </svg>
                          <span>Apple</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="text-[11px] text-[#A89FA9] text-center pt-2 leading-relaxed">
                    By continuing, you agree to Sakshi Clothing{' '}
                    <Link to="/terms" target="_blank" className="text-[#C6A15B] underline hover:text-white transition-colors">Terms of Service</Link>{' '}
                    and{' '}
                    <Link to="/privacy" target="_blank" className="text-[#C6A15B] underline hover:text-white transition-colors">Privacy Policy</Link>.
                  </p>
                </div>
              )}

              {/* Step 2: 6-Digit Auto-Advancing OTP Form */}
              {step === 'otp' && (
                <form onSubmit={handleVerifyOtp} className="space-y-5">
                  <div className="flex justify-between gap-1.5 sm:gap-2">
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => { otpInputsRef.current[idx] = el; }}
                        type="text"
                        inputMode="numeric"
                        autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                        pattern="[0-9]*"
                        maxLength={6}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        autoFocus={idx === 0}
                        className="w-11 sm:w-12 h-12 sm:h-14 bg-[#140F16] border border-[#3E2B40] focus:border-[#C6A15B] focus:ring-2 focus:ring-[#C6A15B]/30 rounded-xl text-center text-xl font-mono font-bold text-[#C6A15B] focus:outline-none transition-colors"
                        aria-label={`Verification code digit ${idx + 1}`}
                      />
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || otp.join('').length !== 6}
                    className="w-full py-3.5 px-4 bg-[#7B1E2B] hover:bg-[#621721] text-white border border-[#C6A15B]/30 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99] min-h-[48px]"
                  >
                    {isLoading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <>
                        <span>Verify & Continue</span>
                        <ArrowRight size={14} />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between text-xs text-[#A89FA9] pt-1">
                    <button
                      type="button"
                      onClick={() => { setStep('start'); setError(''); }}
                      className="hover:text-white transition-colors underline min-h-[44px] flex items-center"
                    >
                      Change email
                    </button>
                    
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={resendCooldown > 0 || isLoading}
                      className="inline-flex items-center gap-1 hover:text-[#C6A15B] transition-colors disabled:opacity-50 min-h-[44px]"
                    >
                      <RotateCw size={12} className={isLoading ? 'animate-spin' : ''} />
                      <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}</span>
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        </div>
      </main>

      {/* ─── 3. BOTTOM FOOTER WITH MARGIN-TOP AUTO (NEVER OVERLAPS FORM) ──── */}
      <footer 
        className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-4 mt-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#A89FA9] border-t border-white/10 shrink-0"
        style={{
          paddingBottom: 'calc(var(--safe-bottom, 0px) + 0.75rem)'
        }}
      >
        <span className="flex items-center gap-2 text-white/70">
          <ShieldCheck size={14} className="text-[#C6A15B]" />
          <span>Secure sign-in & one-time code authentication</span>
        </span>

        <div className="flex items-center gap-4">
          <Link to="/terms" className="hover:text-white transition-colors">
            Terms
          </Link>
          <span>•</span>
          <Link to="/privacy" className="hover:text-white transition-colors">
            Privacy
          </Link>
          <span>•</span>
          <Link to="/contact" className="hover:text-white transition-colors">
            Help
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default AuthPage;
