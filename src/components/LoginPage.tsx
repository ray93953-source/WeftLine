import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { type AuthProviderId, signInWithProvider } from '../lib/firebase';

interface LoginPageProps {
  onSignedIn: (providerId: AuthProviderId) => void;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-current" aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 fill-current" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function formatAuthError(err: unknown, providerLabel: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return `${providerLabel} sign-in window was closed before completing.`;
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
  }
  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/configuration-not-found' ||
    code === 'auth/invalid-credential'
  ) {
    return `${providerLabel} sign-in is not yet enabled in your Firebase project. Enable it in Firebase Console under Authentication → Sign-in method, or sign in with Google ID now.`;
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists with this email using a different sign-in provider. Please sign in with the original provider.';
  }
  return err instanceof Error
    ? err.message
    : `Unable to sign in with ${providerLabel}. Please try again.`;
}

export function LoginPage({ onSignedIn }: LoginPageProps) {
  const [busyProvider, setBusyProvider] = useState<AuthProviderId | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignIn = async (providerId: AuthProviderId, label: string) => {
    setBusyProvider(providerId);
    setErrorMessage(null);
    try {
      await signInWithProvider(providerId);
      onSignedIn(providerId);
    } catch (err) {
      setErrorMessage(formatAuthError(err, label));
    } finally {
      setBusyProvider(null);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* Analytics imagery full-bleed background */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950"
      >
        <img
          src="/src/assets/images/analytics_login_backdrop_1798015912593.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-slate-950/55" />
      </div>

      {/* Centered Authentication Card */}
      <main className="relative z-10 w-full max-w-[440px]">
        <div className="bg-white/95 backdrop-blur-md border border-white/60 rounded-2xl shadow-2xl p-7 sm:p-9">
          <div className="mb-7">
            <div className="font-display text-lg font-bold tracking-tight text-slate-900">
              WeftLine
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight mt-4">
              Sign in to your analytics workspace
            </h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Sign in with your Google, Apple, or Facebook account to upload your sales CSV and
              explore interactive visualizations.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-relaxed"
            >
              {errorMessage}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={busyProvider !== null}
              onClick={() => void handleSignIn('google.com', 'Google ID')}
              className="w-full min-h-[46px] px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 rounded-xl text-sm font-medium flex items-center justify-center gap-3 transition-colors disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {busyProvider === 'google.com' ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
              ) : (
                <GoogleIcon />
              )}
              <span>Continue with Google ID</span>
            </button>

            <button
              type="button"
              disabled={busyProvider !== null}
              onClick={() => void handleSignIn('apple.com', 'Apple ID')}
              className="w-full min-h-[46px] px-4 py-2.5 bg-slate-950 hover:bg-slate-800 text-white border border-slate-950 rounded-xl text-sm font-medium flex items-center justify-center gap-3 transition-colors disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {busyProvider === 'apple.com' ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <AppleIcon />
              )}
              <span>Continue with Apple ID</span>
            </button>

            <button
              type="button"
              disabled={busyProvider !== null}
              onClick={() => void handleSignIn('facebook.com', 'Facebook ID')}
              className="w-full min-h-[46px] px-4 py-2.5 bg-[#1877F2] hover:bg-[#166FE5] text-white border border-[#1877F2] rounded-xl text-sm font-medium flex items-center justify-center gap-3 transition-colors disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2]"
            >
              {busyProvider === 'facebook.com' ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <FacebookIcon />
              )}
              <span>Continue with Facebook ID</span>
            </button>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>Sales Analytics Suite</span>
            <span>CSV Import · Multi-View Charts</span>
          </div>
        </div>
      </main>
    </div>
  );
}
