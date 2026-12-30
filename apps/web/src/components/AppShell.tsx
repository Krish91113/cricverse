'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Bell,
  Gamepad2,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/cn';
import { AvatarBadge } from './AvatarBadge';

export function CricVerseWordmark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" fill="#C8FF45" />
        <path
          d="M7 23L16 7L25 23"
          stroke="#080A08"
          strokeWidth="3.2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <rect x="13" y="21" width="6" height="4" fill="#080A08" />
        <line x1="11" y1="16" x2="21" y2="16" stroke="#080A08" strokeWidth="2.4" />
      </svg>
      <span className="font-display text-base uppercase tracking-[0.06em] text-cv-ink sm:text-lg">
        CRIC<span className="text-cv-lime">VERSE</span>
      </span>
    </span>
  );
}

export function AppShell({
  children,
  fullBleed = false,
}: {
  children: React.ReactNode;
  fullBleed?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { href: '/', label: 'Home' },
    { href: '/games', label: 'Games' },
    ...(user ? [{ href: '/dashboard', label: 'HQ' }] : []),
    { href: '/tournaments', label: 'Tournaments' },
    { href: '/leaderboard', label: 'Leaderboard' },
    { href: '/community', label: 'Community' },
  ];

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-cv-bg pb-16 text-cv-ink md:pb-0">
      {/* Global Navigation */}
      <header
        className={cn(
          'sticky top-0 z-50 border-b transition-all duration-200',
          scrolled
            ? 'h-14 border-cv-border bg-cv-bg/95 backdrop-blur-md'
            : 'h-16 border-cv-border/60 bg-cv-bg/80 backdrop-blur-sm',
        )}
      >
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <Link href="/" className="shrink-0 focus:outline-none">
            <CricVerseWordmark />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'relative px-3 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] transition',
                    active ? 'text-cv-lime' : 'text-cv-dim hover:text-cv-ink',
                  )}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-3 -bottom-[1px] h-[2px] bg-cv-lime" />
                  )}
                </Link>
              );
            })}
            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className={cn(
                  'relative inline-flex items-center gap-1 px-3 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] transition',
                  isActive('/admin') ? 'text-cv-gold' : 'text-cv-dim hover:text-cv-gold',
                )}
              >
                <Shield className="h-3 w-3" />
                Admin
              </Link>
            )}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {user && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="inline-flex h-9 w-9 items-center justify-center border border-cv-border bg-cv-surface text-cv-dim transition hover:border-cv-lime hover:text-cv-lime"
                >
                  <Bell className="h-4 w-4" />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 top-11 z-50 w-72 border border-cv-border bg-cv-card p-4 shadow-brutal-dark">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="cv-label text-cv-ink">Arena Feed</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-cv-dim hover:text-cv-ink"
                        aria-label="Close notifications"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-cv-dim">
                      Live room invites appear via shareable 6-character codes. Match results save
                      automatically to your profile.
                    </p>
                  </div>
                )}
              </div>
            )}

            {user ? (
              <>
                <Link
                  href="/profile"
                  className="inline-flex items-center gap-2 border border-cv-border bg-cv-surface px-2.5 py-1.5 text-xs font-semibold text-cv-ink transition hover:border-cv-lime"
                >
                  <AvatarBadge avatar={user.avatar} name={user.displayName} size="sm" />
                  <span className="max-w-[110px] truncate font-heading uppercase tracking-wide">
                    {user.displayName}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="inline-flex h-9 w-9 items-center justify-center border border-cv-border bg-cv-surface text-cv-dim transition hover:border-[#FF5A5F] hover:text-[#FF5A5F]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link href="/auth" className="cv-btn-secondary py-2">
                  Sign in
                </Link>
                <Link href="/auth?mode=register" className="cv-btn-primary py-2">
                  Join Arena
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="inline-flex h-9 w-9 items-center justify-center border border-cv-border bg-cv-surface text-cv-ink lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile/Tablet Dropdown */}
        {mobileOpen && (
          <div className="border-b border-cv-border bg-cv-surface px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'border-l-2 px-3 py-2.5 font-mono text-xs uppercase tracking-[0.15em]',
                    isActive(item.href)
                      ? 'border-cv-lime bg-cv-card text-cv-lime'
                      : 'border-transparent text-cv-dim',
                  )}
                >
                  {item.label}
                </Link>
              ))}
              {user && (
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="border-l-2 border-transparent px-3 py-2.5 font-mono text-xs uppercase tracking-[0.15em] text-cv-dim"
                >
                  Profile
                </Link>
              )}
              {user?.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="border-l-2 border-transparent px-3 py-2.5 font-mono text-xs uppercase tracking-[0.15em] text-cv-gold"
                >
                  Admin
                </Link>
              )}
              <div className="mt-3 flex gap-2 border-t border-cv-border pt-3">
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void handleLogout();
                    }}
                    className="cv-btn-secondary w-full text-[#FF5A5F]"
                  >
                    <LogOut className="h-4 w-4" /> Sign out ({user.displayName})
                  </button>
                ) : (
                  <>
                    <Link
                      href="/auth"
                      onClick={() => setMobileOpen(false)}
                      className="cv-btn-secondary flex-1"
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/auth?mode=register"
                      onClick={() => setMobileOpen(false)}
                      className="cv-btn-primary flex-1"
                    >
                      Join Arena
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main
        className={cn(
          fullBleed ? 'w-full' : 'mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10',
        )}
      >
        {children}
      </main>

      {/* Editorial Footer */}
      <footer className="mt-14 border-t border-cv-border bg-cv-surface">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-10">
          <div className="space-y-3">
            <CricVerseWordmark />
            <p className="max-w-xs text-xs leading-relaxed text-cv-dim">
              Multiplayer cricket gaming made for fans. Real-time rooms, virtual auctions, and
              competitive leaderboards — zero real-money wagering.
            </p>
          </div>
          <div>
            <p className="cv-label mb-3 text-cv-ink">Play</p>
            <ul className="space-y-2 text-xs text-cv-dim">
              <li><Link href="/games" className="hover:text-cv-lime">Explore Games</Link></li>
              <li><Link href="/leaderboard" className="hover:text-cv-lime">Leaderboard</Link></li>
              <li><Link href="/tournaments" className="hover:text-cv-lime">Tournaments</Link></li>
              <li><Link href="/lobby" className="hover:text-cv-lime">Live Lobby</Link></li>
            </ul>
          </div>
          <div>
            <p className="cv-label mb-3 text-cv-ink">Company</p>
            <ul className="space-y-2 text-xs text-cv-dim">
              <li><Link href="/about" className="hover:text-cv-lime">About</Link></li>
              <li><Link href="/contact" className="hover:text-cv-lime">Contact</Link></li>
              <li><Link href="/community" className="hover:text-cv-lime">Community</Link></li>
            </ul>
          </div>
          <div>
            <p className="cv-label mb-3 text-cv-ink">Legal</p>
            <ul className="space-y-2 text-xs text-cv-dim">
              <li><Link href="/privacy" className="hover:text-cv-lime">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-cv-lime">Terms of Service</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-cv-border/60 py-4 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-cv-muted">
          © 2026 CRICVERSE — CRICKET IS BETTER TOGETHER. · DEVELOPED BY{' '}
          <a
            href="https://www.linkedin.com/in/krish9113/"
            target="_blank"
            rel="noreferrer"
            className="text-cv-lime transition hover:underline"
          >
            KRISH
          </a>
        </div>
      </footer>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-cv-border bg-cv-bg/95 backdrop-blur-md md:hidden"
      >
        {[
          { href: '/', label: 'Home', icon: Home },
          { href: '/games', label: 'Games', icon: Gamepad2 },
          { href: user ? '/dashboard' : '/lobby', label: user ? 'HQ' : 'Lobby', icon: LayoutDashboard },
          { href: '/leaderboard', label: 'Ranks', icon: Trophy },
          { href: user ? '/profile' : '/auth', label: user ? 'Profile' : 'Join', icon: user ? User : Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = isActive(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-2 font-mono text-[9px] uppercase tracking-wider',
                active ? 'text-cv-lime' : 'text-cv-muted',
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
