'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { LeaderboardEntry } from '@cricverse/shared-types';
import {
  ArrowRight,
  ArrowUpRight,
  Crown,
  Gavel,
  Link2,
  Shield,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AvatarBadge } from '@/components/AvatarBadge';
import { Reveal } from '@/components/ui/Reveal';
import { TiltCard } from '@/components/ui/TiltCard';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

const HeroCricketScene = dynamic(
  () => import('@/components/three/HeroCricketScene').then((m) => m.HeroCricketScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[340px] w-full items-center justify-center border border-cv-border/40 bg-cv-surface/40 sm:h-[430px] lg:h-[490px]">
        <span className="cv-label animate-pulse text-cv-lime">INITIALIZING 3D ARENA...</span>
      </div>
    ),
  },
);

interface LiveStats {
  registeredPlayers: number;
  openRooms: number;
  activeMatches: number;
  completedMatches: number;
  cricketPlayers: number;
  aliases: number;
}

const MARQUEE_ITEMS = [
  'PLAY DIFFERENT',
  'CRICKET NAME CHAIN',
  'IPL AUCTION ARENA',
  'SERVER-AUTHORITATIVE',
  '₹130 CR VIRTUAL PURSE',
  'BUILD YOUR LEGACY',
  '10 IPL FRANCHISES',
  'ZERO PAY-TO-WIN',
];

export default function LandingPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<LiveStats | null>(null);
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    apiFetch<LiveStats>('/leaderboard/stats')
      .then(setStats)
      .catch(() => {});
    apiFetch<LeaderboardEntry[]>('/leaderboard?game=all')
      .then((rows) => setLeaders(rows.slice(0, 5)))
      .catch(() => {});
  }, []);

  return (
    <AppShell fullBleed>
      {/* ==================== HERO ==================== */}
      <section className="relative overflow-hidden border-b border-cv-border bg-cv-bg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cv-grid bg-[size:48px_48px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[8%] top-[10%] h-[420px] w-[420px] rounded-full bg-cv-lime/10 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-[12%] h-[280px] w-[280px] rounded-full bg-cv-gold/8 blur-[110px]"
        />

        <div className="relative mx-auto grid max-w-[1440px] items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:px-10 lg:py-20">
          {/* Left Editorial Headline */}
          <div className="space-y-7 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 border border-cv-lime/50 bg-cv-lime/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-cv-lime">
                <span className="h-1.5 w-1.5 animate-cv-pulse rounded-full bg-cv-lime" />
                MULTIPLAYER CRICKET UNIVERSE
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-cv-muted">
                28.6139° N / 77.2090° E
              </span>
            </div>

            <h1 className="font-display text-[clamp(2.9rem,8vw,6.4rem)] uppercase leading-[0.9] tracking-[-0.03em] text-cv-ink">
              CRICKET.
              <br />
              BUT MAKE IT
              <br />
              <span className="text-cv-lime">A GAME.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-cv-dim sm:text-lg">
              Challenge your friends. Build your dream squad. Win the ultimate cricket showdown —
              powered by live server-authoritative rooms, real-time auctions, and competitive
              leaderboards.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={user ? '/dashboard' : '/auth?mode=register'}
                className="cv-btn-primary px-7 py-3.5 text-xs"
              >
                {user ? 'ENTER THE ARENA' : 'ENTER THE ARENA'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/games" className="cv-btn-secondary px-7 py-3.5 text-xs">
                EXPLORE GAMES
              </Link>
            </div>

            <div className="grid max-w-xl grid-cols-3 border-t border-cv-border pt-5">
              <div>
                <p className="font-mono text-lg font-bold text-cv-ink sm:text-xl">
                  {stats ? `${stats.cricketPlayers}+` : '169+'}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-cv-muted">
                  Cricketers
                </p>
              </div>
              <div className="border-l border-cv-border pl-4">
                <p className="font-mono text-lg font-bold text-cv-lime sm:text-xl">
                  {stats ? stats.aliases : '214'}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-cv-muted">
                  Aliases Indexed
                </p>
              </div>
              <div className="border-l border-cv-border pl-4">
                <p className="font-mono text-lg font-bold text-cv-gold sm:text-xl">10</p>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-cv-muted">
                  Franchises
                </p>
              </div>
            </div>
          </div>

          {/* Right 3D Centerpiece */}
          <div className="relative lg:col-span-5">
            <div className="relative border border-cv-border bg-cv-surface/40 p-2">
              {/* Editorial corner ticks */}
              <span className="pointer-events-none absolute -left-[1px] -top-[1px] h-4 w-4 border-l-2 border-t-2 border-cv-lime" />
              <span className="pointer-events-none absolute -right-[1px] -top-[1px] h-4 w-4 border-r-2 border-t-2 border-cv-lime" />
              <span className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-4 w-4 border-b-2 border-l-2 border-cv-gold" />
              <span className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-4 w-4 border-b-2 border-r-2 border-cv-gold" />

              <div className="flex items-center justify-between border-b border-cv-border/70 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-cv-dim">
                <span>OBJ / CV-BALL_01</span>
                <span className="text-cv-lime">INTERACTIVE 3D</span>
              </div>

              <HeroCricketScene />

              <div className="flex items-center justify-between border-t border-cv-border/70 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-cv-muted">
                <span>MOVE CURSOR TO ROTATE</span>
                <span>SEASON 01</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== A. LIVE ACTIVITY STRIP ==================== */}
      <section className="border-b border-cv-border bg-cv-surface">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-y divide-cv-border sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {[
            {
              label: 'REGISTERED PLAYERS',
              value: stats ? String(stats.registeredPlayers) : '—',
              accent: 'text-cv-ink',
            },
            {
              label: 'OPEN LOBBY ROOMS',
              value: stats ? String(stats.openRooms) : '—',
              accent: 'text-cv-lime',
            },
            {
              label: 'ACTIVE MATCHES',
              value: stats ? String(stats.activeMatches) : '—',
              accent: 'text-cv-gold',
            },
            {
              label: 'COMPLETED MATCHES',
              value: stats ? String(stats.completedMatches) : '—',
              accent: 'text-cv-blue',
            },
          ].map((item) => (
            <div key={item.label} className="px-5 py-5 lg:px-8">
              <p className="cv-label">{item.label}</p>
              <p className={`mt-1 font-display text-3xl tracking-tight ${item.accent}`}>
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {/* Acid-Lime Editorial Ticker */}
        <div className="overflow-hidden border-t border-cv-border bg-cv-lime py-2 text-[#080A08]">
          <div className="cv-marquee-track font-mono text-[11px] font-bold uppercase tracking-[0.22em]">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span key={idx} className="mx-6 inline-flex items-center gap-6">
                <span>{item}</span>
                <span>//</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== B. GAME UNIVERSE ==================== */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <Reveal>
          <div className="mb-10 flex flex-col gap-4 border-b border-cv-border pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="cv-label text-cv-lime">[ 01 // GAME UNIVERSE ]</p>
              <h2 className="mt-2 font-display text-4xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
                CHOOSE YOUR <span className="text-cv-lime">FORMAT.</span>
              </h2>
            </div>
            <Link href="/games" className="cv-btn-secondary">
              ALL 6 FORMATS <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        {/* Featured Live Pair — Asymmetrical Editorial Split */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* 1. Cricket Name Chain (7 cols) */}
          <Reveal className="lg:col-span-7">
            <TiltCard
              accent="lime"
              className="group h-full border border-cv-border bg-cv-card transition-colors hover:border-cv-lime"
            >
              <div className="flex h-full flex-col justify-between p-7 sm:p-9">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 border border-cv-lime bg-cv-lime/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-cv-lime">
                      <span className="h-1.5 w-1.5 rounded-full bg-cv-lime" /> LIVE NOW · 2–10P
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-cv-muted">
                      FORMAT / 01
                    </span>
                  </div>

                  {/* Signature Letter Chain Visual */}
                  <div className="mt-7 flex items-center gap-3 overflow-hidden border border-cv-border/70 bg-cv-bg px-4 py-5 font-display text-4xl sm:text-6xl">
                    <span className="text-cv-ink">R</span>
                    <span className="font-mono text-base text-cv-lime">→</span>
                    <span className="border border-cv-lime bg-cv-lime px-3 py-0.5 text-[#080A08]">
                      A
                    </span>
                    <span className="font-mono text-base text-cv-lime">→</span>
                    <span className="text-cv-ink">S</span>
                    <span className="ml-auto hidden font-mono text-[10px] uppercase tracking-[0.14em] text-cv-dim sm:block">
                      ROHIT SHARMA → AB DE VILLIERS
                    </span>
                  </div>

                  <h3 className="mt-6 font-display text-3xl uppercase text-cv-ink sm:text-4xl">
                    CRICKET NAME CHAIN
                  </h3>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-cv-dim">
                    High-speed Antakshari for cricket minds. Chain real cricketers under
                    server-locked countdowns with canonical alias resolution and duplicate blocks.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-cv-border pt-5">
                  <div className="flex gap-2 font-mono text-[10px] uppercase tracking-wider text-cv-dim">
                    <span className="border border-cv-border px-2 py-1">LIVES</span>
                    <span className="border border-cv-border px-2 py-1">SURVIVAL</span>
                    <span className="border border-cv-border px-2 py-1">POINTS</span>
                  </div>
                  <Link href="/rooms/create?game=name-chain" className="cv-btn-primary">
                    <Link2 className="h-4 w-4" /> PLAY NOW
                  </Link>
                </div>
              </div>
            </TiltCard>
          </Reveal>

          {/* 2. IPL Auction Arena (5 cols) */}
          <Reveal delay={0.08} className="lg:col-span-5">
            <TiltCard
              accent="gold"
              className="group h-full border border-cv-border bg-cv-card transition-colors hover:border-cv-gold"
            >
              <div className="flex h-full flex-col justify-between p-7 sm:p-9">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 border border-cv-gold bg-cv-gold/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-cv-gold">
                      <span className="h-1.5 w-1.5 rounded-full bg-cv-gold" /> LIVE NOW · ₹130 CR
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-cv-muted">
                      FORMAT / 02
                    </span>
                  </div>

                  <div className="mt-7 border border-cv-gold/30 bg-cv-bg p-5">
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-cv-dim">
                          VIRTUAL PURSE
                        </p>
                        <p className="font-display text-4xl text-cv-gold sm:text-5xl">₹130CR</p>
                      </div>
                      <Gavel className="h-12 w-12 text-cv-gold/80" strokeWidth={1.5} />
                    </div>
                  </div>

                  <h3 className="mt-6 font-display text-3xl uppercase text-cv-ink">
                    IPL AUCTION ARENA
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-cv-dim">
                    Command one of all 10 IPL franchises with custom crests. Outbid rivals live, manage purse
                    protection, draft your Playing XI, and score out of 100.
                  </p>
                </div>

                <div className="mt-8 flex items-center justify-between gap-4 border-t border-cv-border pt-5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-cv-dim">
                    QUICK · CLASSIC · FULL
                  </span>
                  <Link href="/rooms/create?game=auction" className="cv-btn-gold">
                    PLAY NOW
                  </Link>
                </div>
              </div>
            </TiltCard>
          </Reveal>
        </div>

        {/* Upcoming 4 Formats — Editorial Preview Mosaic */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              num: '03',
              title: 'CRICKET QUIZ',
              desc: 'Timed MCQ trivia with speed & streak multipliers.',
              badge: 'ELECTRIC BLUE',
              accent: 'text-cv-blue border-cv-blue/40',
              tilt: 'blue' as const,
              glyph: '?',
            },
            {
              num: '04',
              title: 'GUESS THE CRICKETER',
              desc: 'Progressive career clues and silhouette reveals.',
              badge: 'COMING SOON',
              accent: 'text-cv-lime border-cv-lime/40',
              tilt: 'lime' as const,
              glyph: 'ID',
            },
            {
              num: '05',
              title: 'CRICKET WORDLE',
              desc: 'Six attempts. Daily player names & jargon.',
              badge: 'COMING SOON',
              accent: 'text-cv-lime border-cv-lime/40',
              tilt: 'lime' as const,
              glyph: 'W6',
            },
            {
              num: '06',
              title: 'BUILD PLAYING XI',
              desc: 'Budget draft challenge with automated scoring.',
              badge: 'COMING SOON',
              accent: 'text-cv-gold border-cv-gold/40',
              tilt: 'gold' as const,
              glyph: 'XI',
            },
          ].map((item, i) => (
            <Reveal key={item.num} delay={i * 0.05}>
              <Link href="/games" className="block h-full">
                <TiltCard
                  accent={item.tilt}
                  className="h-full border border-cv-border bg-cv-surface p-5 transition-colors hover:border-cv-ink/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-cv-muted">/{item.num}</span>
                    <span className={`border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] ${item.accent}`}>
                      COMING SOON
                    </span>
                  </div>
                  <div className="my-5 font-display text-5xl leading-none text-cv-elevated">
                    {item.glyph}
                  </div>
                  <h4 className="font-heading text-base font-bold uppercase tracking-wide text-cv-ink">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-cv-dim">{item.desc}</p>
                </TiltCard>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ==================== C. HOW IT WORKS ==================== */}
      <section className="border-y border-cv-border bg-cv-surface">
        <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10">
          <p className="cv-label text-cv-lime">[ 02 // PROTOCOL ]</p>
          <h2 className="mt-2 font-display text-3xl uppercase text-cv-ink sm:text-5xl">
            THREE MOVES TO <span className="text-cv-lime">KICKOFF.</span>
          </h2>

          <div className="mt-10 grid gap-0 border border-cv-border md:grid-cols-3 md:divide-x md:divide-cv-border">
            {[
              {
                step: '01',
                title: 'CREATE OR JOIN A ROOM',
                desc: 'Host configures rules and receives a unique 6-character code or shareable invite URL.',
                icon: Shield,
              },
              {
                step: '02',
                title: 'CHALLENGE YOUR RIVALS',
                desc: 'Real-time Socket.IO sync keeps timers, bids, turns, and duplicates strictly server-authoritative.',
                icon: Swords,
              },
              {
                step: '03',
                title: 'CLIMB & COLLECT',
                desc: 'Every completed match awards XP, updates your profile history, and climbs global standings.',
                icon: Trophy,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="border-b border-cv-border p-7 last:border-b-0 md:border-b-0">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-5xl text-cv-lime/25">{item.step}</span>
                    <Icon className="h-5 w-5 text-cv-lime" />
                  </div>
                  <h3 className="mt-6 font-heading text-lg font-bold uppercase tracking-wide text-cv-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-cv-dim">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== D. COMPETITIVE SECTION ==================== */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Top Players (Real DB data!) */}
          <div className="lg:col-span-7">
            <div className="mb-5 flex items-end justify-between">
              <div>
                <p className="cv-label text-cv-gold">[ 03 // COMPETITIVE ]</p>
                <h2 className="mt-2 font-display text-3xl uppercase text-cv-ink sm:text-4xl">
                  LIVE <span className="text-cv-gold">STANDINGS.</span>
                </h2>
              </div>
              <Link href="/leaderboard" className="font-mono text-xs uppercase tracking-wider text-cv-lime hover:underline">
                FULL TABLE →
              </Link>
            </div>

            <div className="border border-cv-border bg-cv-card">
              {leaders.length === 0 ? (
                <div className="p-10 text-center">
                  <Trophy className="mx-auto h-9 w-9 text-cv-gold/60" />
                  <p className="mt-3 font-heading text-base font-bold uppercase text-cv-ink">
                    THE #1 SEAT IS OPEN
                  </p>
                  <p className="mt-1 text-xs text-cv-dim">
                    Finish a live match to record the first official leaderboard entry.
                  </p>
                  <Link href="/lobby" className="cv-btn-gold mt-5">
                    START FIRST MATCH
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-cv-border">
                  {leaders.map((row) => (
                    <div key={row.userId} className="flex items-center justify-between px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center font-mono text-xs font-bold ${
                            row.rank === 1
                              ? 'bg-cv-gold text-[#080A08]'
                              : row.rank === 2
                                ? 'bg-[#D2D4CC] text-[#080A08]'
                                : row.rank === 3
                                  ? 'bg-[#CD7F32] text-[#080A08]'
                                  : 'bg-cv-elevated text-cv-dim'
                          }`}
                        >
                          {row.rank}
                        </span>
                        <AvatarBadge avatar={row.avatar} name={row.displayName} size="sm" />
                        <span className="font-heading text-sm font-bold uppercase text-cv-ink">
                          {row.displayName}
                        </span>
                        {row.rank === 1 && <Crown className="h-3.5 w-3.5 text-cv-gold" />}
                      </div>
                      <div className="text-right font-mono text-xs">
                        <span className="font-bold text-cv-lime">{row.totalPoints} PTS</span>
                        <span className="ml-3 text-cv-muted">{row.wins}W</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Season 01 Tournaments Spotlight */}
          <div className="lg:col-span-5">
            <div className="mb-5">
              <p className="cv-label text-cv-blue">[ 04 // EVENTS ]</p>
              <h2 className="mt-2 font-display text-3xl uppercase text-cv-ink sm:text-4xl">
                SEASON <span className="text-cv-blue">01.</span>
              </h2>
            </div>

            <div className="space-y-4">
              <div className="border border-cv-blue/40 bg-cv-card p-6">
                <span className="border border-cv-blue px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-cv-blue">
                  ROADMAP · UPCOMING
                </span>
                <h3 className="mt-3 font-heading text-xl font-bold uppercase text-cv-ink">
                  KNOCKOUT BRACKETS &amp; COMMUNITY CUPS
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-cv-dim">
                  Multi-round Name Chain cups and 10-team Classic IPL Auctions are planned for
                  Season 01. Private friend rooms are live today.
                </p>
                <Link href="/tournaments" className="cv-btn-blue mt-5">
                  VIEW ROADMAP
                </Link>
              </div>

              <div className="border border-cv-border bg-cv-surface p-5">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-cv-lime">
                  <Zap className="h-3.5 w-3.5" /> QUICK JOIN
                </div>
                <p className="mt-2 text-xs text-cv-dim">
                  Already have a 6-character invite code from a friend?
                </p>
                <Link href="/rooms/join" className="cv-btn-secondary mt-3 w-full">
                  JOIN BY CODE
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== E. FINAL CTA ==================== */}
      <section className="mx-auto max-w-[1440px] px-4 pb-8 sm:px-6 lg:px-10">
        <Reveal>
          <div className="relative overflow-hidden border-2 border-cv-lime bg-cv-card px-6 py-14 text-center sm:px-12 sm:py-20">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-cv-halftone bg-[size:18px_18px] opacity-25"
            />
            <div className="relative mx-auto max-w-2xl space-y-6">
              <p className="cv-label text-cv-lime">[ READY TO COMPETE? ]</p>
              <h2 className="font-display text-4xl uppercase leading-[0.95] text-cv-ink sm:text-6xl">
                YOUR CRICKET UNIVERSE IS <span className="text-cv-lime">WAITING.</span>
              </h2>
              <div className="pt-2">
                <Link
                  href={user ? '/lobby' : '/auth?mode=register'}
                  className="cv-btn-primary px-9 py-4 text-sm shadow-brutal-dark"
                >
                  ENTER CRICVERSE <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </AppShell>
  );
}
