import React, { useRef, useState } from 'react';
import { UserProfile } from '../types/echoform';
import { FIREBASE_PROJECT_ID } from '../services/firebase';
import {
  checkPasswordStrength,
  completeGoogleAccountSetup,
  normalizeUsername,
  registerCloudAccount,
  requestPasswordReset,
  signInCloudAccount,
  signInWithGoogleAccount,
  signOutCloudAccount,
} from '../services/auth';
import {
  Lock,
  Eye,
  EyeOff,
  Check,
  X,
  ShieldCheck,
  AtSign,
  User,
  Mail,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Copy,
} from 'lucide-react';

interface AuthGateProps {
  initialMode?: 'signup' | 'signin' | 'google_setup';
  suggestedName?: string;
  googleEmail?: string;
  onAuthenticated: (profile: UserProfile, isAdmin: boolean) => void;
}

type AuthMode = 'signup' | 'signin' | 'forgot' | 'google_setup';

export const AuthGate: React.FC<AuthGateProps> = ({
  initialMode = 'signin',
  suggestedName = '',
  googleEmail = '',
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [realName, setRealName] = useState(suggestedName);
  const [email, setEmail] = useState(googleEmail);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsProviderSetup, setNeedsProviderSetup] = useState(false);
  const [copiedConsoleUrl, setCopiedConsoleUrl] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<'email' | 'google' | null>(null);
  const [googlePendingEmail, setGooglePendingEmail] = useState(googleEmail);
  const submitLockRef = useRef(false);

  const submitting = busyAction !== null;
  const firebaseAuthConsoleUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`;

  const checks = checkPasswordStrength(password);
  const allPasswordRulesMet = checks.minLength && checks.hasUppercase && checks.hasSpecial;
  const previewHandle = normalizeUsername(username);
  const confirmTouched = confirmPassword.length > 0;
  const passwordsMatch = confirmTouched && password === confirmPassword;

  const switchMode = (nextMode: AuthMode) => {
    if (submitLockRef.current) return;
    setMode(nextMode);
    setError(null);
    setNeedsProviderSetup(false);
    setSuccessMsg(null);
    setPassword('');
    setConfirmPassword('');
  };

  const handleCopyConsoleUrl = async () => {
    try {
      await navigator.clipboard.writeText(firebaseAuthConsoleUrl);
      setCopiedConsoleUrl(true);
      window.setTimeout(() => setCopiedConsoleUrl(false), 2000);
    } catch {
      // Fallback ignored in restricted clipboard environments
    }
  };

  const handleGoogleSignIn = async () => {
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setError(null);
    setNeedsProviderSetup(false);
    setSuccessMsg(null);
    setBusyAction('google');
    try {
      const result = await signInWithGoogleAccount();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.needsProfileSetup) {
        setRealName(result.suggestedName);
        setGooglePendingEmail(result.email);
        setUsername('');
        setMode('google_setup');
        return;
      }
      onAuthenticated(result.profile, result.isAdmin);
    } finally {
      submitLockRef.current = false;
      setBusyAction(null);
    }
  };

  const handleCancelGoogleSetup = async () => {
    if (submitLockRef.current) return;
    await signOutCloudAccount();
    setGooglePendingEmail('');
    switchMode('signin');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    setError(null);
    setNeedsProviderSetup(false);
    setSuccessMsg(null);

    if (mode === 'signup') {
      if (!allPasswordRulesMet) {
        setError('Please meet all password requirements below.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter the same password.');
        return;
      }
      submitLockRef.current = true;
      setBusyAction('email');
      try {
        const result = await registerCloudAccount({
          realName,
          email,
          username,
          password,
          confirmPassword,
        });
        if (!result.ok) {
          setError(result.error);
          setNeedsProviderSetup(Boolean(result.needsProviderSetup));
          return;
        }
        onAuthenticated(result.profile, result.isAdmin);
      } finally {
        submitLockRef.current = false;
        setBusyAction(null);
      }
      return;
    }

    if (mode === 'signin') {
      if (!username.trim()) {
        setError('Username is mandatory to sign in.');
        return;
      }
      submitLockRef.current = true;
      setBusyAction('email');
      try {
        const result = await signInCloudAccount({ username, email, password });
        if (!result.ok) {
          setError(result.error);
          setNeedsProviderSetup(Boolean(result.needsProviderSetup));
          return;
        }
        onAuthenticated(result.profile, result.isAdmin);
      } finally {
        submitLockRef.current = false;
        setBusyAction(null);
      }
      return;
    }

    if (mode === 'forgot') {
      if (!username.trim()) {
        setError('Please enter your username first.');
        return;
      }
      submitLockRef.current = true;
      setBusyAction('email');
      try {
        const result = await requestPasswordReset({ username, email });
        if (!result.ok) {
          setError(result.error);
          setNeedsProviderSetup(Boolean(result.needsProviderSetup));
          return;
        }
        setSuccessMsg(
          `A password recovery email has been sent to ${result.maskedEmail}. Check your inbox (and spam folder) to reset your password.`
        );
      } finally {
        submitLockRef.current = false;
        setBusyAction(null);
      }
      return;
    }

    if (mode === 'google_setup') {
      submitLockRef.current = true;
      setBusyAction('email');
      try {
        const result = await completeGoogleAccountSetup({ realName, username });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        onAuthenticated(result.profile, result.isAdmin);
      } finally {
        submitLockRef.current = false;
        setBusyAction(null);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[360px] bg-gradient-to-r from-violet-600/20 to-cyan-500/20 blur-[130px] rounded-full pointer-events-none" />

      <div className="relative z-10 w-full max-w-md bg-zinc-900/75 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-[#01040B] border border-cyan-500/30 overflow-hidden shadow-lg shadow-violet-500/30 mb-3">
            <img
              src="/assets/echoform-e-icon.png"
              alt="ECHOFORM"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="font-bold tracking-widest text-xl bg-gradient-to-r from-white via-violet-200 to-cyan-300 bg-clip-text text-transparent">
            ZYVALIN ECHOFORM
          </h1>
          <p className="text-[11px] uppercase tracking-wider text-violet-400 font-medium mt-1">
            Living Experiences Platform
          </p>
        </div>

        {/* Mode Tabs (hidden on Forgot / Google Setup) */}
        {(mode === 'signup' || mode === 'signin') && (
          <div className="grid grid-cols-2 gap-1 bg-black/50 p-1 rounded-xl border border-white/10 mb-5">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === 'signin'
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === 'signup'
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {mode === 'forgot' && (
          <div className="mb-5">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white mb-3 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </button>
            <div className="flex items-center gap-2 text-white font-semibold text-base">
              <KeyRound className="w-4 h-4 text-cyan-400" />
              Reset Your Password
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              Enter your username and registered email address. We will send a password recovery email to that address.
            </p>
          </div>
        )}

        {mode === 'google_setup' && (
          <div className="mb-5">
            <h2 className="text-base font-semibold text-white">Finish Setting Up Your Account</h2>
            <p className="text-xs text-zinc-400 mt-1">
              Signed in as <span className="text-cyan-300">{googlePendingEmail}</span>. Choose a public username — your real name and email stay private.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {(mode === 'signup' || mode === 'google_setup') && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-realname" className="text-xs font-medium text-zinc-200">
                  Your Full Name *
                </label>
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400">
                  <ShieldCheck className="w-3 h-3" />
                  Never shown publicly
                </span>
              </div>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-realname"
                  type="text"
                  autoComplete="name"
                  required
                  value={realName}
                  onChange={(e) => setRealName(e.target.value)}
                  placeholder="Enter your real name (private)"
                  className="w-full bg-black/60 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>
          )}

          {/* Username is mandatory in ALL modes */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="auth-username" className="text-xs font-medium text-zinc-200">
                Public Username *
              </label>
              {mode === 'signin' && (
                <span className="text-[10px] text-cyan-400 font-medium">Mandatory</span>
              )}
            </div>
            <div className="relative">
              <AtSign className="w-4 h-4 text-cyan-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. night_explorer"
                className="w-full bg-black/60 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
              />
            </div>
            {(mode === 'signup' || mode === 'google_setup') && previewHandle && (
              <p className="text-[11px] text-cyan-300 mt-1">
                Publicly displayed as <span className="font-semibold">@{previewHandle}</span>
              </p>
            )}
          </div>

          {mode !== 'google_setup' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-email" className="text-xs font-medium text-zinc-200">
                  Registered Email *
                </label>
                <span className="text-[10px] text-zinc-400">Private • Used for recovery</span>
              </div>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-black/60 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>
          )}

          {(mode === 'signup' || mode === 'signin') && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-password" className="text-xs font-medium text-zinc-200">
                  Password *
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'signup' ? 'Min. 8 chars, 1 capital, 1 special' : 'Enter your password'
                  }
                  className="w-full bg-black/60 border border-white/15 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {mode === 'signup' && (
                <ul className="mt-2.5 space-y-1.5 text-[11px]">
                  <li
                    className={`flex items-center gap-2 ${
                      checks.minLength ? 'text-emerald-400' : 'text-zinc-400'
                    }`}
                  >
                    {checks.minLength ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-zinc-500" />
                    )}
                    At least 8 characters
                  </li>
                  <li
                    className={`flex items-center gap-2 ${
                      checks.hasUppercase ? 'text-emerald-400' : 'text-zinc-400'
                    }`}
                  >
                    {checks.hasUppercase ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-zinc-500" />
                    )}
                    At least 1 capital letter (A–Z)
                  </li>
                  <li
                    className={`flex items-center gap-2 ${
                      checks.hasSpecial ? 'text-emerald-400' : 'text-zinc-400'
                    }`}
                  >
                    {checks.hasSpecial ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-zinc-500" />
                    )}
                    At least 1 special character (!@#$%^&*...)
                  </li>
                </ul>
              )}
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-confirm" className="block text-xs font-medium text-zinc-200 mb-1.5">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full bg-black/60 border border-white/15 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmTouched && (
                <p
                  className={`mt-1.5 flex items-center gap-1.5 text-[11px] ${
                    passwordsMatch ? 'text-emerald-400' : 'text-red-300'
                  }`}
                >
                  {passwordsMatch ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Passwords match
                    </>
                  ) : (
                    <>
                      <X className="w-3.5 h-3.5" />
                      Passwords do not match
                    </>
                  )}
                </p>
              )}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className={`p-3 rounded-xl border text-xs space-y-2.5 ${
                needsProviderSetup
                  ? 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {needsProviderSetup && (
                <div className="flex flex-wrap items-center gap-2 pl-6">
                  <button
                    type="button"
                    onClick={() => void handleCopyConsoleUrl()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/35 text-[11px] font-semibold text-amber-100 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedConsoleUrl ? 'Link Copied' : 'Copy Firebase Console Link'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleGoogleSignIn()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-60"
                  >
                    Use Google Sign-In
                  </button>
                </div>
              )}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-cyan-500 text-white text-sm font-semibold shadow-lg shadow-violet-600/30 hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {busyAction === 'email' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {mode === 'signup'
                    ? 'Creating account...'
                    : mode === 'signin'
                    ? 'Signing in...'
                    : mode === 'forgot'
                    ? 'Sending email...'
                    : 'Saving profile...'}
                </span>
              </>
            ) : (
              <>
                <span>
                  {mode === 'signup'
                    ? 'Create Account & Enter'
                    : mode === 'signin'
                    ? 'Sign In'
                    : mode === 'forgot'
                    ? 'Send Password Reset Email'
                    : 'Complete Setup & Enter'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          {mode === 'google_setup' && (
            <button
              type="button"
              onClick={handleCancelGoogleSetup}
              className="w-full py-2 text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Cancel & use a different account
            </button>
          )}
        </form>

        {(mode === 'signin' || mode === 'signup') && (
          <>
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">or</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleGoogleSignIn()}
              className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {busyAction === 'google' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Connecting to Google...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>
          </>
        )}

        <p className="text-[11px] text-center text-zinc-500 mt-5">
          Accounts are stored securely in the cloud with strict privacy isolation. Real names and emails are never shown publicly.
        </p>
      </div>
    </div>
  );
};
