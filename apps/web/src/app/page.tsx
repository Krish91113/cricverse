'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { LeaderboardEntry } from '@cricverse/shared-types';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Crown,
  Shield,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AvatarBadge } from '@/components/AvatarBadge';
import { Reveal } from '@/components/ui/Reveal';
import { TiltCard } from '@/components/ui/TiltCard';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/cn';

const HeroCricketScene = dynamic(
  () => import('@/components/three/HeroCricketScene').then((m) => m.HeroCricketScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center sm:h-[400px] lg:h-[450px]">
        <span className="cv-label animate-pulse text-cv-lime">LOADING 3D BALL...</span>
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

interface HomeGameCard {
  id: string;
  num: string;
  title: string;
  description: string;
  category: string;
  multiplayer: string;
  status: 'LIVE' | 'COMING_SOON';
  accent: 'lime' | 'gold' | 'blue';
  image: string;
  imageAlt: string;
  href: string;
  ctaLabel: string;
  spanClass: string;
  imgHeightClass: string;
}

const HOME_GAMES: HomeGameCard[] = [
  {
    id: 'name-chain',
    num: '01',
    title: 'CRICKET NAME CHAIN',
    description:
      'Every name counts. Every letter matters. Challenge your friends in the ultimate cricket knowledge chain.',
    category: 'WORD CHAIN',
    multiplayer: '2–10P MULTIPLAYER',
    status: 'LIVE',
    accent: 'lime',
    image: '/images/games/name-chain.jpg',
    imageAlt: 'Crimson cricket ball linked to glowing dark glass chain tiles',
    href: '/rooms/create?game=name-chain',
    ctaLabel: 'PLAY NOW',
    spanClass: 'lg:col-span-7',
    imgHeightClass: 'h-56 sm:h-64 lg:h-72',
  },
  {
    id: 'auction',
    num: '02',
    title: 'IPL AUCTION ARENA',
    description: 'Build your dream squad, manage your purse and outbid your rivals.',
    category: 'LIVE STRATEGY',
    multiplayer: '2–10P MULTIPLAYER',
    status: 'LIVE',
    accent: 'gold',
    image: '/images/games/auction.jpg',
    imageAlt: 'Matte-black and brushed gold auction gavel with floating player card silhouettes',
    href: '/rooms/create?game=auction',
    ctaLabel: 'PLAY NOW',
    spanClass: 'lg:col-span-5',
    imgHeightClass: 'h-56 sm:h-64 lg:h-72',
  },
  {
    id: 'quiz',
    num: '03',
    title: 'CRICKET QUIZ',
    description: 'Think you know cricket? Put your knowledge to the test.',
    category: 'TRIVIA',
    multiplayer: 'MULTIPLAYER',
    status: 'COMING_SOON',
    accent: 'blue',
    image: '/images/games/quiz.jpg',
    imageAlt: 'Obsidian cricket stumps illuminated under electric blue and acid lime lighting',
    href: '/games',
    ctaLabel: 'VIEW FORMAT',
    spanClass: 'lg:col-span-5',
    imgHeightClass: 'h-52 sm:h-56',
  },
  {
    id: 'guess',
    num: '04',
    title: 'GUESS THE CRICKETER',
    description: "Follow the clues and figure out which cricket star we're talking about.",
    category: 'DEDUCTION',
    multiplayer: 'MULTIPLAYER',
    status: 'COMING_SOON',
    accent: 'lime',
    image: '/images/games/guess-cricketer.jpg',
    imageAlt: 'Backlit silhouette of a cricket batter emerging from dark stadium mist',
    href: '/games',
    ctaLabel: 'VIEW FORMAT',
    spanClass: 'lg:col-span-7',
    imgHeightClass: 'h-52 sm:h-56',
  },
  {
    id: 'wordle',
    num: '05',
    title: 'CRICKET WORDLE',
    description: 'Crack the cricket-inspired word challenge.',
    category: 'DAILY PUZZLE',
    multiplayer: 'SOLO / DAILY',
    status: 'COMING_SOON',
    accent: 'lime',
    image: '/images/games/wordle.jpg',
    imageAlt: 'Isometric grid of dark beveled tiles glowing in electric lime and gold',
    href: '/games',
    ctaLabel: 'VIEW FORMAT',
    spanClass: 'lg:col-span-5',
    imgHeightClass: 'h-52 sm:h-56',
  },
  {
    id: 'playing-xi',
    num: '06',
    title: 'BUILD YOUR PLAYING XI',
    description: 'Pick your perfect eleven and show everyone your cricket strategy.',
    category: 'SQUAD DRAFT',
    multiplayer: 'MULTIPLAYER DRAFT',
    status: 'COMING_SOON',
    accent: 'gold',
    image: '/images/games/playing-xi.jpg',
    imageAlt: 'Top-down tactical dark stadium oval with glowing fielding formation markers',
    href: '/games',
    ctaLabel: 'VIEW FORMAT',
    spanClass: 'lg:col-span-7',
    imgHeightClass: 'h-52 sm:h-56',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'CREATE OR JOIN',
    desc: 'Create a private room or join your friends with a room code.',
    icon: Shield,
  },
  {
    step: '02',
    title: 'PLAY YOUR GAME',
    desc: 'Choose your challenge and put your cricket knowledge or strategy to the test.',
    icon: Swords,
  },
  {
    step: '03',
    title: 'CLIMB THE RANKS',
    desc: 'Earn points, collect achievements and compete for the top spot.',
    icon: Trophy,
  },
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
      {/* ==================== 1. HERO ==================== */}
      <section className="relative overflow-hidden border-b border-cv-border bg-cv-bg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cv-grid bg-[size:48px_48px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[6%] top-[6%] h-[420px] w-[420px] rounded-full bg-cv-lime/10 blur-[130px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-[10%] h-[260px] w-[260px] rounded-full bg-cv-gold/8 blur-[110px]"
        />

        <div className="relative mx-auto grid max-w-[1440px] items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-10 lg:px-10 lg:py-16">
          {/* Left Editorial Copy */}
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 border border-cv-lime/50 bg-cv-lime/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-cv-lime">
                <span className="h-1.5 w-1.5 animate-cv-pulse rounded-full bg-cv-lime" />
                MULTIPLAYER CRICKET NETWORK
              </span>
              <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-cv-muted sm:inline">
                SEASON 01 // LIVE
              </span>
            </div>

            <h1 className="font-display text-[clamp(2.55rem,6.8vw,5.6rem)] uppercase leading-[0.92] tracking-[-0.03em] text-cv-ink">
              CRICKET IS
              <br />
              BETTER WHEN
              <br />
              YOU PLAY
              <br />
              <span className="text-cv-lime">TOGETHER.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-cv-dim sm:text-lg">
              Challenge your friends, test your cricket knowledge, build your dream squad and
              compete in games made for cricket fans.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a href="#games" className="cv-btn-primary px-7 py-3.5 text-xs">
                FIND A GAME <ArrowRight className="h-4 w-4" />
              </a>
              <a href="#how-it-works" className="cv-btn-secondary px-7 py-3.5 text-xs">
                SEE HOW IT WORKS
              </a>
            </div>
          </div>

          {/* Right 3D Crimson Cricket Ball Showcase */}
          <div className="relative lg:col-span-5">
            <div className="relative border border-cv-border bg-cv-surface/50 p-2">
              <span className="pointer-events-none absolute -left-[1px] -top-[1px] h-4 w-4 border-l-2 border-t-2 border-cv-lime" />
              <span className="pointer-events-none absolute -right-[1px] -top-[1px] h-4 w-4 border-r-2 border-t-2 border-cv-lime" />
              <span className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-4 w-4 border-b-2 border-l-2 border-cv-gold" />
              <span className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-4 w-4 border-b-2 border-r-2 border-cv-gold" />

              <div className="flex items-center justify-between border-b border-cv-border/70 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-cv-dim">
                <span>MATCH BALL // LEATHER</span>
                <span className="text-cv-lime">INTERACTIVE 3D</span>
              </div>

              <div className="relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(200,255,69,0.08),transparent_62%)]"
                />
                <HeroCricketScene />
              </div>

              <div className="flex items-center justify-between border-t border-cv-border/70 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-cv-muted">
                <span>MOVE TO ROTATE</span>
                <span>{stats ? `${stats.cricketPlayers.toLocaleString()} PLAYERS INDEXED` : '10 IPL FRANCHISES'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 2. GAME DISCOVERY ==================== */}
      <section id="games" className="mx-auto max-w-[1440px] scroll-mt-16 px-4 py-14 sm:px-6 lg:px-10 lg:py-16">
        <Reveal>
          <div className="mb-8 flex flex-col gap-4 border-b border-cv-border pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="cv-label text-cv-lime">[ GAME DISCOVERY ]</p>
              <h2 className="mt-2 font-display text-3xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
                FIND YOUR KIND OF <span className="text-cv-lime">CRICKET.</span>
              </h2>
              <p className="mt-2 text-sm text-cv-dim sm:text-base">
                Different games. Same passion for cricket.
              </p>
            </div>
            <Link href="/games" className="cv-btn-secondary shrink-0">
              FILTER ALL GAMES <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        {/* Asymmetric Editorial Grid — All 6 Games Immediately Visible */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-12">
          {HOME_GAMES.map((game, idx) => {
            const isLive = game.status === 'LIVE';
            const borderHover =
              game.accent === 'gold'
                ? 'hover:border-cv-gold'
                : game.accent === 'blue'
                  ? 'hover:border-cv-blue'
                  : 'hover:border-cv-lime';
            const statusClass = isLive
              ? game.accent === 'gold'
                ? 'border-cv-gold bg-cv-gold/15 text-cv-gold'
                : 'border-cv-lime bg-cv-lime/15 text-cv-lime'
              : 'border-cv-border bg-cv-bg/85 text-cv-dim';
            const ctaClass = isLive
              ? game.accent === 'gold'
                ? 'cv-btn-gold'
                : 'cv-btn-primary'
              : 'cv-btn-secondary';

            return (
              <Reveal key={game.id} delay={idx * 0.04} className={game.spanClass}>
                <TiltCard
                  accent={game.accent}
                  className={cn(
                    'group flex h-full flex-col border border-cv-border bg-cv-card transition-colors',
                    borderHover,
                  )}
                >
                  {/* Distinct Art Visual */}
                  <Link href={game.href} className={cn('relative block w-full overflow-hidden bg-cv-bg', game.imgHeightClass)}>
                    <img
                      src={game.image}
                      alt={game.imageAlt}
                      loading={idx < 2 ? 'eager' : 'lazy'}
                      className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-cv-card via-cv-card/15 to-transparent"
                    />
                    <div className="absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] backdrop-blur-sm',
                          statusClass,
                        )}
                      >
                        {isLive && (
                          <span
                            className={cn(
                              'h-1.5 w-1.5 rounded-full',
                              game.accent === 'gold' ? 'bg-cv-gold' : 'bg-cv-lime',
                            )}
                          />
                        )}
                        {isLive ? 'LIVE NOW' : 'COMING SOON'}
                      </span>
                      <span className="border border-cv-border/80 bg-cv-bg/80 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-cv-ink backdrop-blur-sm">
                        /{game.num} · {game.category}
                      </span>
                    </div>
                  </Link>

                  {/* Card Content */}
                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-cv-muted">
                        <Users className="h-3.5 w-3.5 text-cv-lime" />
                        <span>{game.multiplayer}</span>
                      </div>
                      <h3 className="mt-2 font-display text-2xl uppercase leading-tight text-cv-ink sm:text-[1.7rem]">
                        {game.title}
                      </h3>
                      <p className="mt-2 max-w-xl text-sm leading-relaxed text-cv-dim">
                        {game.description}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-4 border-t border-cv-border/80 pt-4">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-cv-muted">
                        {isLive ? 'SERVER-AUTHORITATIVE' : 'IN DEVELOPMENT'}
                      </span>
                      <Link href={game.href} className={cn(ctaClass, 'px-5 py-2 text-[11px]')}>
                        {game.ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </TiltCard>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ==================== 3. LIVE COMMUNITY ==================== */}
      <section className="border-y border-cv-border bg-cv-surface">
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 cv-label text-cv-lime">
                <span className="h-2 w-2 animate-cv-pulse rounded-full bg-cv-lime" />
                LIVE COMMUNITY STATS
              </p>
              <h2 className="mt-2 font-display text-3xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
                THE GAME IS BETTER <span className="text-cv-lime">TOGETHER.</span>
              </h2>
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-cv-muted">
              {stats
                ? `PLAYER INDEX: ${stats.cricketPlayers.toLocaleString()} CRICKETERS · ${stats.aliases.toLocaleString()} ALIASES`
                : 'SYNCING LIVE DATABASE...'}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 border border-cv-border bg-cv-bg lg:grid-cols-4">
            {[
              {
                label: 'REGISTERED PLAYERS',
                value: stats ? stats.registeredPlayers.toLocaleString() : '—',
                accent: 'text-cv-ink',
              },
              {
                label: 'ACTIVE GAME ROOMS',
                value: stats ? stats.openRooms.toLocaleString() : '—',
                accent: 'text-cv-lime',
              },
              {
                label: 'LIVE MATCHES',
                value: stats ? stats.activeMatches.toLocaleString() : '—',
                accent: 'text-cv-gold',
              },
              {
                label: 'COMPLETED MATCHES',
                value: stats ? stats.completedMatches.toLocaleString() : '—',
                accent: 'text-cv-blue',
              },
            ].map((item, idx) => (
              <div
                key={item.label}
                className={cn(
                  'p-6 lg:p-7',
                  idx % 2 === 1 && 'border-l border-cv-border',
                  idx >= 2 && 'border-t border-cv-border lg:border-t-0',
                  idx >= 1 && 'lg:border-l lg:border-cv-border',
                )}
              >
                <p className="cv-label">{item.label}</p>
                <p className={cn('mt-2 font-display text-4xl tracking-tight sm:text-5xl', item.accent)}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-cv-muted">
            Live database counts pulled directly from the CricVerse API. Real-time online presence
            counts will appear once socket telemetry is enabled.
          </p>
        </div>
      </section>

      {/* ==================== 4. HOW IT WORKS ==================== */}
      <section
        id="how-it-works"
        className="mx-auto max-w-[1440px] scroll-mt-16 px-4 py-14 sm:px-6 lg:px-10"
      >
        <Reveal>
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="cv-label text-cv-lime">[ HOW IT WORKS ]</p>
              <h2 className="mt-2 font-display text-3xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
                GET IN. <span className="text-cv-lime">PLAY.</span> WIN.
              </h2>
            </div>
            <Link href="/rooms/join" className="cv-btn-secondary shrink-0">
              HAVE A ROOM CODE?
            </Link>
          </div>
        </Reveal>

        <div className="grid border border-cv-border bg-cv-card md:grid-cols-3 md:divide-x md:divide-cv-border">
          {HOW_IT_WORKS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.step} delay={idx * 0.06}>
                <div className="relative h-full border-b border-cv-border p-7 last:border-b-0 md:border-b-0">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-5xl text-cv-lime/30">{item.step}</span>
                    <span className="inline-flex h-10 w-10 items-center justify-center border border-cv-border bg-cv-surface text-cv-lime">
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <h3 className="mt-6 font-heading text-lg font-bold uppercase tracking-wide text-cv-ink">
                    {item.step} — {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-cv-dim">{item.desc}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ==================== 5. LEADERBOARD ==================== */}
      <section className="border-y border-cv-border bg-cv-surface">
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="cv-label text-cv-gold">[ LEADERBOARD ]</p>
              <h2 className="mt-2 font-display text-3xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
                WHO&apos;S ON <span className="text-cv-gold">TOP?</span>
              </h2>
            </div>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-cv-lime hover:underline"
            >
              VIEW FULL LEADERBOARD <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="border border-cv-border bg-cv-card">
            {leaders.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <Trophy className="h-10 w-10 text-cv-gold/70" />
                <p className="mt-3 font-display text-xl uppercase text-cv-ink">
                  THE #1 SPOT IS WIDE OPEN
                </p>
                <p className="mt-1.5 max-w-md text-xs text-cv-dim">
                  No completed matches yet. Finish a live game of Cricket Name Chain or IPL Auction
                  Arena to claim the first verified rank on the board.
                </p>
                <Link href="/rooms/create" className="cv-btn-gold mt-5">
                  START FIRST MATCH <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-cv-border">
                <div className="hidden grid-cols-12 px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-cv-muted sm:grid">
                  <span className="col-span-1">RANK</span>
                  <span className="col-span-6">PLAYER</span>
                  <span className="col-span-3 text-right">POINTS</span>
                  <span className="col-span-2 text-right">WINS</span>
                </div>
                {leaders.map((row) => (
                  <div
                    key={row.userId}
                    className={cn(
                      'grid grid-cols-12 items-center gap-3 px-5 py-3.5 transition-colors hover:bg-cv-elevated/40',
                      row.rank === 1 && 'bg-cv-gold/5',
                    )}
                  >
                    <div className="col-span-2 sm:col-span-1">
                      <span
                        className={cn(
                          'inline-flex h-8 w-8 items-center justify-center font-mono text-xs font-bold',
                          row.rank === 1
                            ? 'bg-cv-gold text-[#080A08]'
                            : row.rank === 2
                              ? 'bg-[#D2D4CC] text-[#080A08]'
                              : row.rank === 3
                                ? 'bg-[#CD7F32] text-[#080A08]'
                                : 'border border-cv-border bg-cv-surface text-cv-dim',
                        )}
                      >
                        {row.rank}
                      </span>
                    </div>
                    <div className="col-span-6 flex min-w-0 items-center gap-3 sm:col-span-6">
                      <AvatarBadge avatar={row.avatar} name={row.displayName} size="sm" />
                      <span className="truncate font-heading text-sm font-bold uppercase text-cv-ink">
                        {row.displayName}
                      </span>
                      {row.rank === 1 && <Crown className="h-4 w-4 shrink-0 text-cv-gold" />}
                    </div>
                    <div className="col-span-4 text-right font-mono text-xs sm:col-span-3">
                      <span className="font-bold text-cv-lime">{row.totalPoints} PTS</span>
                    </div>
                    <div className="hidden text-right font-mono text-xs text-cv-ink sm:col-span-2 sm:block">
                      {row.wins}W
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ==================== 6. TOURNAMENTS ==================== */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10">
        <Reveal>
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="cv-label text-cv-gold">[ TOURNAMENTS // ROADMAP ]</p>
              <h2 className="mt-2 font-display text-3xl uppercase leading-[0.95] text-cv-ink sm:text-5xl">
                THE NEXT CHALLENGE <span className="text-cv-gold">STARTS HERE.</span>
              </h2>
            </div>
            <Link href="/tournaments" className="cv-btn-secondary shrink-0">
              FULL ROADMAP <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Large Featured Event (Clearly labelled planned/sample) */}
          <div className="flex flex-col justify-between border border-cv-gold/60 bg-cv-card p-7 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-cv-gold bg-cv-gold/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-cv-gold">
                  PLANNED EVENT · REGISTRATION TBD
                </span>
                <span className="border border-cv-border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-cv-dim">
                  FREE ENTRY
                </span>
              </div>
              <h3 className="mt-4 font-display text-3xl uppercase leading-tight text-cv-ink sm:text-4xl">
                10-FRANCHISE MEGA AUCTION CUP
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-cv-dim">
                Full Classic ₹130 Cr virtual purse auction across 10 IPL franchises with accelerated
                unsold rounds and automated 100-point Playing XI scoring.
              </p>

              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-cv-border pt-5 font-mono text-xs sm:grid-cols-4">
                <div>
                  <dt className="text-[10px] text-cv-muted">FORMAT</dt>
                  <dd className="mt-1 text-cv-ink">CLASSIC AUCTION</dd>
                </div>
                <div>
                  <dt className="text-[10px] text-cv-muted">ENTRY</dt>
                  <dd className="mt-1 text-cv-lime">FREE ACCOUNT</dd>
                </div>
                <div>
                  <dt className="text-[10px] text-cv-muted">START DATE</dt>
                  <dd className="mt-1 text-cv-ink">TBD</dd>
                </div>
                <div>
                  <dt className="text-[10px] text-cv-muted">PARTICIPANTS</dt>
                  <dd className="mt-1 text-cv-ink">UP TO 10 / TABLE</dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/rooms/create?game=auction" className="cv-btn-gold">
                HOST PRACTICE ROOM <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/tournaments" className="cv-btn-secondary">
                EVENT DETAILS
              </Link>
            </div>
          </div>

          {/* 2 Secondary Planned Events */}
          <div className="grid gap-5 lg:col-span-5">
            {[
              {
                tag: 'PLANNED · REGISTRATION TBD',
                title: 'NAME CHAIN KNOCKOUT CUP',
                format: 'LIVES MODE · 30S TIMER',
                meta: 'START: TBD · 2–10 PLAYERS / ROOM',
                href: '/rooms/create?game=name-chain',
                cta: 'HOST PRACTICE ROOM',
                accent: 'border-cv-lime/40 text-cv-lime',
              },
              {
                tag: 'PLANNED · REGISTRATION TBD',
                title: 'WEEKEND COMMUNITY LADDER',
                format: 'ALL FORMATS · WEEKLY POINTS',
                meta: 'START: TBD · OPEN TO ALL MEMBERS',
                href: '/leaderboard',
                cta: 'VIEW LIVE LADDER',
                accent: 'border-cv-blue/40 text-cv-blue',
              },
            ].map((ev) => (
              <div key={ev.title} className="flex flex-col justify-between border border-cv-border bg-cv-surface p-6">
                <div>
                  <span className={cn('inline-block border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em]', ev.accent)}>
                    {ev.tag}
                  </span>
                  <h3 className="mt-3 font-heading text-xl font-bold uppercase text-cv-ink">
                    {ev.title}
                  </h3>
                  <p className="mt-1.5 font-mono text-[10px] uppercase text-cv-dim">{ev.format}</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-cv-muted">
                    <Calendar className="h-3 w-3" /> {ev.meta}
                  </p>
                </div>
                <div className="mt-4 border-t border-cv-border pt-3">
                  <Link href={ev.href} className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-cv-lime hover:underline">
                    {ev.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 7. FINAL CTA ==================== */}
      <section className="mx-auto max-w-[1440px] px-4 pb-6 sm:px-6 lg:px-10">
        <Reveal>
          <div className="relative overflow-hidden border-2 border-cv-lime bg-cv-lime px-6 py-14 text-center text-[#080A08] sm:px-12 sm:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-15"
              style={{
                backgroundImage: 'radial-gradient(#080A08 1px, transparent 1px)',
                backgroundSize: '18px 18px',
              }}
            />
            <div className="relative mx-auto max-w-3xl space-y-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#080A08]/75">
                [ YOUR TURN ]
              </p>
              <h2 className="font-display text-3xl uppercase leading-[0.95] text-[#080A08] sm:text-6xl">
                GOT A FRIEND WHO KNOWS CRICKET?
              </h2>
              <p className="mx-auto max-w-lg text-sm font-medium text-[#080A08]/80 sm:text-base">
                There&apos;s only one way to find out. Challenge them on CricVerse.
              </p>
              <div className="pt-2">
                <Link
                  href={user ? '/rooms/create' : '/auth?mode=register'}
                  className="inline-flex items-center justify-center gap-2 border-2 border-[#080A08] bg-[#080A08] px-8 py-4 font-heading text-xs font-bold uppercase tracking-[0.16em] text-cv-lime transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#191D17] sm:text-sm"
                >
                  START PLAYING <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </AppShell>
  );
}
