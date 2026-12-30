'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Lock, Mail, User } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useToast } from '@/components/ToastProvider';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/cn';
import { AVATAR_OPTIONS } from '@/lib/format';

function AuthFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, login, register } = useAuth();
  const { toast } = useToast();

  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const nextPath = searchParams.get('next') || '/dashboard';

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState<string>('cricket-ball');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) router.replace(nextPath);
  }, [user, router, nextPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        toast('Welcome back to CricVerse.', 'success');
      } else {
        await register({ email, password, displayName, avatar });
        toast('Account initialized. Welcome to the Arena.', 'success');
      }
      router.push(nextPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (demoEmail: string, demoPassword: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-0 border border-cv-border bg-cv-card md:grid-cols-12">
      {/* Left editorial strip */}
      <div className="flex flex-col justify-between border-b border-cv-border bg-cv-surface p-8 md:col-span-5 md:border-b-0 md:border-r">
        <div>
          <p className="cv-label text-cv-lime">[ ACCESS // ARENA ]</p>
          <h1 className="mt-4 font-display text-3xl uppercase leading-[0.95] text-cv-ink sm:text-4xl">
            BUILD YOUR <span className="text-cv-lime">LEGACY.</span>
          </h1>
          <p className="mt-3 text-xs leading-relaxed text-cv-dim">
            Track XP, match history, win streaks, achievements, and global standings across every
            private room you play.
          </p>
        </div>

        {process.env.NODE_ENV !== 'production' && (
          <div className="mt-8 border-t border-cv-border pt-4">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-cv-muted">
              LOCAL DEV ACCOUNTS
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => quickFill('aarav@cricverse.local', 'Player@123')}
                className="border border-cv-border bg-cv-card px-2.5 py-1 font-mono text-[10px] uppercase text-cv-ink transition hover:border-cv-lime hover:text-cv-lime"
              >
                AARAV
              </button>
              <button
                type="button"
                onClick={() => quickFill('maya@cricverse.local', 'Player@123')}
                className="border border-cv-border bg-cv-card px-2.5 py-1 font-mono text-[10px] uppercase text-cv-ink transition hover:border-cv-lime hover:text-cv-lime"
              >
                MAYA
              </button>
              <button
                type="button"
                onClick={() => quickFill('rohan@cricverse.local', 'Player@123')}
                className="border border-cv-border bg-cv-card px-2.5 py-1 font-mono text-[10px] uppercase text-cv-ink transition hover:border-cv-lime hover:text-cv-lime"
              >
                ROHAN
              </button>
              <button
                type="button"
                onClick={() => quickFill('admin@cricverse.local', 'Admin@123')}
                className="border border-cv-gold/60 bg-cv-gold/10 px-2.5 py-1 font-mono text-[10px] uppercase text-cv-gold transition hover:bg-cv-gold hover:text-[#080A08]"
              >
                ADMIN
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Form */}
      <div className="p-7 sm:p-9 md:col-span-7">
        <div className="mb-6 grid grid-cols-2 border border-cv-border bg-cv-bg">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={cn(
              'py-2.5 font-mono text-xs font-bold uppercase tracking-[0.14em] transition',
              mode === 'login' ? 'bg-cv-lime text-[#080A08]' : 'text-cv-dim hover:text-cv-ink',
            )}
          >
            SIGN IN
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={cn(
              'py-2.5 font-mono text-xs font-bold uppercase tracking-[0.14em] transition',
              mode === 'register' ? 'bg-cv-lime text-[#080A08]' : 'text-cv-dim hover:text-cv-ink',
            )}
          >
            REGISTER
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="displayName" className="cv-label mb-1.5 block">
                Display Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-cv-muted" />
                <input
                  id="displayName"
                  type="text"
                  required
                  minLength={2}
                  maxLength={28}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. ViratFan23"
                  className="cv-input pl-9"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="email" className="cv-label mb-1.5 block">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-cv-muted" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="cv-input pl-9"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="cv-label mb-1.5 block">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-cv-muted" />
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="cv-input pl-9"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <span className="cv-label mb-1.5 block">Select Avatar Monogram</span>
              <div className="grid grid-cols-4 gap-2">
                {AVATAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAvatar(opt.id)}
                    className={cn(
                      'border p-2 font-mono text-[10px] font-bold uppercase transition',
                      avatar === opt.id
                        ? 'border-cv-lime bg-cv-lime text-[#080A08]'
                        : 'border-cv-border bg-cv-bg text-cv-dim hover:border-cv-ink/50',
                    )}
                  >
                    {opt.glyph}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="border border-[#FF5A5F] bg-[#FF5A5F]/10 px-3.5 py-2.5 text-xs text-[#FFB3B5]">
              {error}
            </div>
          )}

          <button type="submit" disabled={submitting} className="cv-btn-primary w-full py-3.5">
            {submitting
              ? 'AUTHENTICATING...'
              : mode === 'login'
                ? 'ENTER CRICVERSE'
                : 'CREATE ACCOUNT'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <AppShell>
      <div className="py-4 sm:py-8">
        <Suspense fallback={<div className="py-12 text-center font-mono text-xs text-cv-dim">LOADING...</div>}>
          <AuthFormInner />
        </Suspense>
      </div>
    </AppShell>
  );
}
